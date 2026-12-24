"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PropertyCard from "@/components/property-card";
import { useAuth } from "@/components/auth-provider";
import { useSavedProperties } from "@/components/saved-properties-provider";
import {
  getPublicSavedProperties,
} from "@/lib/property-engagement";
import type { PropertyListing } from "@/lib/properties";

export default function SavedPropertiesPage() {
  const { user } = useAuth();
  const {
    references,
    isLoaded,
    loadError,
    reload,
    toggleSavedProperty,
  } = useSavedProperties();
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!user || !isLoaded || loadError) {
      return;
    }

    let isCurrent = true;
    setErrorMessage("");
    if (references.length === 0) {
      setProperties([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void getPublicSavedProperties(
      references.map((reference) => reference.property_id),
    )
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
              : "Unable to load saved properties.",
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
  }, [isLoaded, loadError, references, user]);

  const items = useMemo(() => {
    const propertiesById = new Map(
      properties.map((property) => [property.id, property]),
    );
    return references.map((reference) => ({
      reference,
      property: propertiesById.get(reference.property_id) ?? null,
    }));
  }, [properties, references]);

  async function removeProperty(propertyId: string) {
    await toggleSavedProperty(propertyId);
  }

  return (
    <section className="mx-auto max-w-[1320px] px-5 pb-20 pt-9 sm:px-8 sm:pt-12">
      <div className="mb-7">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
          Your shortlist
        </p>
        <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[38px]">
          Saved Properties
        </h1>
        <p className="mt-2 text-sm text-[#78827d]">
          Revisit the listings you have saved.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={reload}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      )}

      {!isLoaded || isLoading ? (
        <div
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading saved properties"
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-[370px] animate-pulse rounded-[18px] border border-[#e9edea] bg-white"
            />
          ))}
        </div>
      ) : loadError || errorMessage ? null : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d9e1db] bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-[#2c3933]">
            No saved properties yet
          </p>
          <p className="mt-2 text-sm text-[#78827d]">
            Tap the heart on a property to add it to your shortlist.
          </p>
          <Link
            href="/#featured-properties"
            className="mt-4 inline-flex text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
          >
            Explore properties
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ reference, property }) =>
            property ? (
              <PropertyCard key={property.id} listing={property} />
            ) : (
              <article
                key={reference.property_id}
                className="flex min-h-56 flex-col items-start justify-between rounded-[18px] border border-[#e9edea] bg-white p-5"
              >
                <div>
                  <p className="font-semibold text-[#2c3933]">
                    This listing is no longer available
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#78827d]">
                    It may have been removed or is no longer publicly visible.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeProperty(reference.property_id)}
                  className="rounded-lg border border-[#dce6de] px-3.5 py-2 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
                >
                  Remove from saved
                </button>
              </article>
            ),
          )}
        </div>
      )}
    </section>
  );
}
