import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BedDouble, Check, MapPin, Ruler } from "lucide-react";
import { notFound } from "next/navigation";
import ContactOwnerForm from "./contact-owner-form";
import listings from "@/data/property-listings.json";

export function generateStaticParams() {
  return listings.map(({ id }) => ({ id }));
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = listings.find((property) => property.id === id);

  if (!listing) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#f7f8f6] pb-16">
      <header className="border-b border-[#e7ebe8] bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#214f40] text-sm font-bold text-white">
              n.
            </span>
            <span className="text-[20px] font-bold tracking-[-0.8px] text-[#1d2925]">
              nestory<span className="text-[#668b72]">.</span>
            </span>
          </Link>
          <Link
            href="/#featured-properties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] transition hover:text-[#193d32]"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Back to homes</span>
            <span className="sm:hidden">Back</span>
          </Link>
        </div>
      </header>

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

        <section
          aria-label="Property photos"
          className="grid gap-3 overflow-hidden rounded-2xl sm:grid-cols-[1.55fr_1fr]"
        >
          <div className="relative min-h-[260px] bg-[#e8ede8] sm:min-h-[440px]">
            <Image
              src={listing.gallery[0]}
              alt={listing.imageAlt}
              fill
              preload
              sizes="(max-width: 640px) 100vw, 65vw"
              className="object-cover"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-1 sm:grid-rows-2">
            {listing.gallery.slice(1, 3).map((photo, index) => (
              <div
                key={photo}
                className="relative min-h-[150px] bg-[#e8ede8] sm:min-h-[210px]"
              >
                <Image
                  src={photo}
                  alt={`${listing.title} interior photo ${index + 2}`}
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 50vw, 35vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </section>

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

            <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 sm:p-7">
              <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
                Amenities
              </h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {listing.amenities.map((amenity) => (
                  <li
                    key={amenity}
                    className="flex items-center gap-3 text-sm text-[#536159]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf4ee] text-[#527960]">
                      <Check size={15} />
                    </span>
                    {amenity}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <ContactOwnerForm propertyTitle={listing.title} />
          </aside>
        </div>
      </div>
    </main>
  );
}
