import type { PropertyListing } from "@/lib/properties";
import {
  FURNISHING_LABELS,
  POSTED_BY_LABELS,
  POSSESSION_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";

export default function PropertyBadges({
  property,
}: {
  property: PropertyListing;
}) {
  const possessionBadge = property.possessionStatus
    ? POSSESSION_STATUS_LABELS[property.possessionStatus]
    : property.propertyAge === "under_construction"
      ? "Under Construction"
      : null;
  const badges = [
    property.propertyType
      ? PROPERTY_TYPE_LABELS[property.propertyType]
      : null,
    property.postedBy ? POSTED_BY_LABELS[property.postedBy] : null,
    property.furnishing ? FURNISHING_LABELS[property.furnishing] : null,
    possessionBadge,
  ].filter((value): value is string => Boolean(value));

  if (badges.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge}
          className="rounded-full border border-[#dce8dd] bg-[#f4f8f5] px-2.5 py-1 text-[10px] font-semibold text-[#436b56]"
        >
          {badge}
        </span>
      ))}
    </div>
  );
}
