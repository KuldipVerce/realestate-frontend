"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BedDouble, MapPin, Ruler } from "lucide-react";
import {
  getPropertyById,
  type PropertyListing,
} from "@/lib/properties";
import SiteHeader from "@/components/site-header";
import PropertyGallery from "@/components/property-gallery";
import ContactOwnerForm from "./contact-owner-form";

type PropertyDetailClientProps = {
  id: string;
};

export default function PropertyDetailClient({
  id,
}: PropertyDetailClientProps) {
  const [listing, setListing] = useState<PropertyListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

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
        <div className="pb-6 pt-8 sm:pt-10">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#688573]">
            <span className="rounded-full bg-[#eaf1eb] px-3 py-1.5">
              {listing.tag}
            </span>
            <span className="rounded-full bg-[#eaf1eb] px-3 py-1.5">
              For {listing.transaction.toLowerCase()}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-[-1px] text-[#1d2925] sm:text-[34px]">
            {listing.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-[#78827d]">
            <MapPin size={16} className="text-[#688573]" />
            {listing.location}, {listing.city}
          </p>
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
                  <p className="mt-1.5 text-sm text-[#78827d]">
                    {listing.priceLabel}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-2 rounded-xl bg-[#f1f5f1] px-3.5 py-2.5 text-sm font-semibold text-[#436b56]">
                    <BedDouble size={17} />
                    {listing.bedrooms} BHK
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-xl bg-[#f1f5f1] px-3.5 py-2.5 text-sm font-semibold text-[#436b56]">
                    <Ruler size={17} />
                    {listing.area.toLocaleString("en-IN")} sq.ft
                  </span>
                </div>
              </div>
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
            <ContactOwnerForm
              propertyId={listing.id}
              propertyTitle={listing.title}
            />
          </aside>
        </div>
      </div>
    </main>
  );
}
