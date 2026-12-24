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

  const visibleBadges = badges.slice(0, 3);
  const extraBadgeCount = badges.length - visibleBadges.length;

  return (
    <div className="flex h-6 min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden">
      {visibleBadges.map((badge) => (
        <span
          key={badge}
          title={badge}
          className="min-w-0 flex-1 truncate whitespace-nowrap rounded-full border border-[#dce8dd] bg-[#f4f8f5] px-2.5 py-1 text-center text-[10px] font-semibold text-[#436b56]"
        >
          {badge}
        </span>
      ))}
      {extraBadgeCount > 0 && (
        <span className="shrink-0 rounded-full border border-border bg-secondary px-2 py-1 text-[10px] font-semibold text-muted-foreground">
          +{extraBadgeCount}
        </span>
      )}
    </div>
  );
}
