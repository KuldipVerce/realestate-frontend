import type { PropertyListing } from "@/lib/properties";
import {
  LISTING_STATUS_BADGE_CLASSES,
  LISTING_STATUS_LABELS,
  MODERATION_STATUS_BADGE_CLASSES,
  MODERATION_STATUS_LABELS,
  VERIFIED_BADGE_CLASS,
} from "@/lib/property-meta";

export default function PropertyLifecycleBadges({
  property,
  prominentVerified = false,
}: {
  property: Pick<
    PropertyListing,
    "listingStatus" | "moderationStatus" | "isVerified"
  >;
  prominentVerified?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span
        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${MODERATION_STATUS_BADGE_CLASSES[property.moderationStatus]}`}
      >
        {MODERATION_STATUS_LABELS[property.moderationStatus]}
      </span>
      <span
        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${LISTING_STATUS_BADGE_CLASSES[property.listingStatus]}`}
      >
        {LISTING_STATUS_LABELS[property.listingStatus]}
      </span>
      {property.isVerified && (
        <span
          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${VERIFIED_BADGE_CLASS} ${
            prominentVerified ? "px-3 py-1.5 text-xs" : ""
          }`}
        >
          Verified
        </span>
      )}
    </div>
  );
}
