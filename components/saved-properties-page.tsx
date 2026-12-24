"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PropertyCard from "@/components/property-card";
import { StaggerGrid, StaggerItem } from "@/components/motion/primitives";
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
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
          Your shortlist
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground sm:text-[38px]">
          Saved Properties
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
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
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <p className="text-base font-semibold text-foreground">
            No saved properties yet
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Tap the heart on a property to add it to your shortlist.
          </p>
          <Link
            href="/#featured-properties"
            className="mt-4 inline-flex text-sm font-semibold text-primary hover:text-primary-hover"
          >
            Explore properties
          </Link>
        </div>
      ) : (
        <StaggerGrid
          animateOnMount
          className="grid min-w-0 grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map(({ reference, property }) =>
            property ? (
              <StaggerItem key={property.id} className="h-full min-w-0">
                <PropertyCard listing={property} />
              </StaggerItem>
            ) : (
              <StaggerItem key={reference.property_id} className="h-full min-w-0">
                <article className="flex min-h-56 flex-col items-start justify-between rounded-2xl border border-border/75 bg-card p-5">
                <div>
                  <p className="font-semibold text-foreground">
                    This listing is no longer available
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    It may have been removed or is no longer publicly visible.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeProperty(reference.property_id)}
                  className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-secondary"
                >
                  Remove from saved
                </button>
              </article>
              </StaggerItem>
            ),
          )}
        </StaggerGrid>
      )}
    </section>
  );
}
