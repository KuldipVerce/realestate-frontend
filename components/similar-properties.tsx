"use client";

import { useEffect, useState } from "react";
import PropertyCard from "@/components/property-card";
import { StaggerGrid, StaggerItem } from "@/components/motion/primitives";
import {
  getSimilarPublicProperties,
} from "@/lib/property-engagement";
import type { PropertyListing } from "@/lib/properties";

export default function SimilarProperties({
  listing,
}: {
  listing: PropertyListing;
}) {
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const isPublic =
    listing.listingStatus === "active" &&
    listing.moderationStatus === "approved";

  useEffect(() => {
    if (!isPublic) {
      setProperties([]);
      setIsLoading(false);
      return;
    }

    let isCurrent = true;
    setIsLoading(true);
    setErrorMessage("");
    void getSimilarPublicProperties(listing)
      .then((loadedProperties) => {
        if (isCurrent) {
          setProperties(loadedProperties);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load similar properties.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [isPublic, listing]);

  if (!isPublic || (!isLoading && !errorMessage && properties.length === 0)) {
    return null;
  }

  return (
    <section className="mx-auto mt-12 max-w-[1200px] px-5 sm:px-8">
      <div className="mb-5">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
          Similar listings
        </p>
        <h2 className="text-2xl font-semibold tracking-[-0.8px] text-[#1d2925]">
          You may also like
        </h2>
      </div>
      {errorMessage ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      ) : isLoading ? (
        <div className="grid min-w-0 grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-[320px] animate-pulse rounded-[18px] border border-[#e9edea] bg-white"
            />
          ))}
        </div>
      ) : (
        <StaggerGrid
          animateOnMount
          className="grid min-w-0 grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {properties.map((property) => (
            <StaggerItem key={property.id} className="h-full min-w-0">
              <PropertyCard listing={property} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </section>
  );
}
