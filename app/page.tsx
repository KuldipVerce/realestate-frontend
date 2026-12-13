"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Home,
  MapPin,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import {
  getProperties,
  type PropertyListing,
} from "@/lib/properties";

type Filters = {
  city: string;
  transaction: "Any" | "Buy" | "Rent";
  bedrooms: string;
  minBudget: string;
  maxBudget: string;
};

export default function HomePage() {
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filters, setFilters] = useState<Filters>({
    city: "",
    transaction: "Any",
    bedrooms: "",
    minBudget: "",
    maxBudget: "",
  });

  useEffect(() => {
    let isCurrent = true;

    async function loadProperties() {
      try {
        const loadedProperties = await getProperties();
        if (isCurrent) {
          setProperties(loadedProperties);
          setLoadError("");
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
          error instanceof Error
            ? error.message
              : "Unable to load properties.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    void loadProperties();

    return () => {
      isCurrent = false;
    };
  }, []);

  const cities = [...new Set(properties.map((listing) => listing.city))];
  const visibleListings = properties.filter((listing) => {
    const cityQuery = filters.city.trim().toLowerCase();
    const matchesCity =
      !cityQuery ||
      listing.city.toLowerCase().includes(cityQuery) ||
      listing.location.toLowerCase().includes(cityQuery);
    const matchesTransaction =
      filters.transaction === "Any" || listing.transaction === filters.transaction;
    const matchesBedrooms =
      !filters.bedrooms || listing.bedrooms === Number(filters.bedrooms);
    const budgetMultiplier = filters.transaction === "Rent" ? 1000 : 10000000;
    const minBudget =
      filters.minBudget === "" ? null : Number(filters.minBudget) * budgetMultiplier;
    const maxBudget =
      filters.maxBudget === "" ? null : Number(filters.maxBudget) * budgetMultiplier;
    const matchesMinBudget =
      minBudget === null ||
      !Number.isFinite(minBudget) ||
      listing.priceValue >= minBudget;
    const matchesMaxBudget =
      maxBudget === null ||
      !Number.isFinite(maxBudget) ||
      listing.priceValue <= maxBudget;

    return (
      matchesCity &&
      matchesTransaction &&
      matchesBedrooms &&
      matchesMinBudget &&
      matchesMaxBudget
    );
  });

  const budgetUnit = filters.transaction === "Rent" ? "k / month" : "Cr";
  const budgetStep = filters.transaction === "Rent" ? "1" : "0.1";
  const budgetDisabled = filters.transaction === "Any";
  const hasActiveFilters =
    filters.city.trim() !== "" ||
    filters.transaction !== "Any" ||
    filters.bedrooms !== "" ||
    filters.minBudget !== "" ||
    filters.maxBudget !== "";

  function resetFilters() {
    setFilters({
      city: "",
      transaction: "Any",
      bedrooms: "",
      minBudget: "",
      maxBudget: "",
    });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document
      .getElementById("featured-properties")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main>
      <header className="mx-auto flex h-[78px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <a href="#" aria-label="Nestory home" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#214f40] text-white">
            <Home size={18} strokeWidth={2.2} />
          </span>
          <span className="text-[21px] font-bold tracking-[-0.8px] text-[#1d2925]">
            nestory<span className="text-[#668b72]">.</span>
          </span>
        </a>
        <nav aria-label="Main navigation" className="flex items-center gap-5">
          <a
            href="#featured-properties"
            className="hidden text-sm font-medium text-[#606b65] transition hover:text-[#214f40] sm:block"
          >
            Explore homes
          </a>
          <Link
            href="/post-property"
            className="rounded-full bg-[#214f40] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193d32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
          >
            Post Property
          </Link>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-[#193d32] text-white">
        <div className="pointer-events-none absolute -right-36 -top-52 h-[510px] w-[510px] rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -right-16 -top-32 h-[360px] w-[360px] rounded-full border border-white/[0.08]" />
        <div className="mx-auto max-w-[1320px] px-5 pb-[105px] pt-[67px] sm:px-8 sm:pb-[115px] sm:pt-[82px]">
          <div className="relative z-10 max-w-[650px]">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[1.4px] text-[#d3e2d5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b9d1a2]" />
              A better way to find home
            </div>
            <h1 className="max-w-[620px] text-[42px] font-semibold leading-[1.08] tracking-[-2.2px] sm:text-[58px] sm:tracking-[-3px]">
              Find a place
              <br className="hidden sm:block" />{" "}
              <span className="font-serif font-normal italic text-[#c5d6b1]">
                to call home.
              </span>
            </h1>
            <p className="mt-5 max-w-[450px] text-[15px] leading-7 text-[#d0ddd5] sm:text-base">
              Thoughtfully picked homes, in the neighbourhoods you love.
              Your next chapter starts here.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="relative z-10 mt-10 grid gap-2 rounded-[20px] bg-white p-3 text-[#1d2925] shadow-[0_18px_50px_rgba(9,28,21,0.2)] sm:mt-12 sm:grid-cols-2 sm:items-center sm:gap-0 sm:rounded-2xl sm:p-2 md:grid-cols-[1.2fr_1fr_1fr_1fr_auto]"
          >
            <label className="flex min-h-[58px] items-center gap-3 border-b border-[#edf0ed] px-3 sm:border-r sm:px-5 md:border-b-0">
              <MapPin size={19} className="shrink-0 text-[#658271]" />
              <span className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[1px] text-[#8b948f]">
                  City
                </span>
                <input
                  type="search"
                  aria-label="Search by city"
                  list="property-cities"
                  placeholder="City or neighbourhood"
                  value={filters.city}
                  onChange={(event) => setFilters({ ...filters, city: event.target.value })}
                  className="w-full bg-transparent text-[14px] font-semibold text-[#25332d] outline-none placeholder:font-normal placeholder:text-[#89938d]"
                />
                <datalist id="property-cities">
                  {cities.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </span>
            </label>

            <label className="flex min-h-[58px] items-center gap-3 border-b border-[#edf0ed] px-3 sm:border-r sm:px-5 md:border-b-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f5f1] text-[#658271]">
                <Home size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[1px] text-[#8b948f]">
                  Looking to
                </span>
                <span className="flex gap-1" role="group" aria-label="Buy or rent">
                  {(["Any", "Buy", "Rent"] as const).map((transaction) => (
                    <button
                      key={transaction}
                      type="button"
                      aria-pressed={filters.transaction === transaction}
                      onClick={() =>
                        setFilters({
                          ...filters,
                          transaction,
                          minBudget: "",
                          maxBudget: "",
                        })
                      }
                      className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                        filters.transaction === transaction
                          ? "bg-[#214f40] text-white"
                          : "text-[#65716a] hover:bg-[#f0f5f1]"
                      }`}
                    >
                      {transaction === "Any" ? "All" : transaction}
                    </button>
                  ))}
                </span>
              </span>
            </label>

            <label className="flex min-h-[58px] items-center gap-3 border-b border-[#edf0ed] px-3 sm:border-r sm:px-5 md:border-b-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f5f1] text-[#658271]">
                <Home size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[1px] text-[#8b948f]">
                  Bedrooms
                </span>
                <select
                  aria-label="Choose bedrooms"
                  value={filters.bedrooms}
                  onChange={(event) => setFilters({ ...filters, bedrooms: event.target.value })}
                  className="w-full appearance-none bg-transparent text-[14px] font-semibold text-[#25332d] outline-none"
                >
                  <option value="">Any BHK</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                </select>
              </span>
              <ChevronDown size={15} className="shrink-0 text-[#89938d]" />
            </label>

            <fieldset
              disabled={budgetDisabled}
              className="flex min-h-[58px] min-w-0 items-center gap-3 px-3 sm:px-5 disabled:opacity-50"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f5f1] text-[#658271]">
                <Wallet size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[1px] text-[#8b948f]">
                  Budget range
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="relative min-w-0 flex-1">
                    <input
                      aria-label={`Minimum budget in ${budgetUnit}`}
                      type="number"
                      min="0"
                      step={budgetStep}
                      value={filters.minBudget}
                      onChange={(event) =>
                        setFilters({ ...filters, minBudget: event.target.value })
                      }
                      placeholder="Min"
                      className="w-full min-w-0 rounded-md border border-[#e5eae6] bg-white px-2 py-1 text-xs font-semibold text-[#25332d] outline-none placeholder:font-normal placeholder:text-[#89938d] focus:border-[#668b72]"
                    />
                  </span>
                  <span aria-hidden="true" className="text-xs text-[#89938d]">
                    –
                  </span>
                  <span className="relative min-w-0 flex-1">
                    <input
                      aria-label={`Maximum budget in ${budgetUnit}`}
                      type="number"
                      min="0"
                      step={budgetStep}
                      value={filters.maxBudget}
                      onChange={(event) =>
                        setFilters({ ...filters, maxBudget: event.target.value })
                      }
                      placeholder="Max"
                      className="w-full min-w-0 rounded-md border border-[#e5eae6] bg-white px-2 py-1 text-xs font-semibold text-[#25332d] outline-none placeholder:font-normal placeholder:text-[#89938d] focus:border-[#668b72]"
                    />
                  </span>
                </span>
                <span className="mt-0.5 block text-[10px] text-[#89938d]">
                  {budgetDisabled
                    ? "Choose Buy or Rent first"
                    : `₹ ${budgetUnit}`}
                </span>
              </span>
            </fieldset>

            <button
              type="submit"
              className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40] sm:col-span-2 sm:mx-2 md:col-span-1 md:mr-1 md:h-[54px]"
            >
              <Search size={17} />
              Search
            </button>
          </form>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#d0ddd5]">
            <span className="font-medium text-white/85">Popular searches</span>
            {["3 BHK in Bengaluru", "Homes in Gurugram", "Rent in Pune"].map(
              (search) => (
                <span key={search} className="flex items-center gap-1.5">
                  {search}
                  <ArrowRight size={12} className="text-[#b9d1a2]" />
                </span>
              ),
            )}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 h-10 w-full bg-gradient-to-t from-black/[0.08] to-transparent" />
      </section>

      <section
        id="featured-properties"
        className="mx-auto max-w-[1320px] px-5 pb-20 pt-[58px] sm:px-8 sm:pt-[70px]"
      >
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
              A few good places
            </p>
            <h2 className="text-[28px] font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[34px]">
              Homes worth a closer look
            </h2>
          </div>
          <a
            href="#featured-properties"
            className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] transition hover:text-[#193d32]"
          >
            Explore all homes
            <ArrowRight size={16} />
          </a>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#78827d]" aria-live="polite">
            {isLoading
              ? "Loading available homes..."
              : `${visibleListings.length} thoughtfully selected ${
                  visibleListings.length === 1 ? "home" : "homes"
                }${
                  filters.city.trim()
                    ? ` matching “${filters.city.trim()}”`
                    : ""
                }`}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="inline-flex items-center gap-2 rounded-lg border border-[#dce6de] bg-white px-3 py-2 text-xs font-semibold text-[#315d4c] transition hover:border-[#315d4c] hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw size={14} />
            Reset Filters
          </button>
        </div>

        {isLoading ? (
          <p className="rounded-2xl border border-[#e7ebe8] bg-white px-6 py-14 text-center text-sm text-[#78827d]">
            Loading properties...
          </p>
        ) : loadError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {loadError}
          </p>
        ) : visibleListings.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleListings.map((listing, index) => (
              <article
                key={listing.id}
                className="group overflow-hidden rounded-[18px] border border-[#e9edea] bg-white shadow-[0_2px_8px_rgba(25,48,37,0.025)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_36px_rgba(25,48,37,0.1)]"
              >
                <div className="relative h-[225px] overflow-hidden bg-[#e8ede8]">
                  <Image
                    src={listing.image}
                    alt={listing.imageAlt}
                    fill
                    unoptimized={!listing.image.startsWith("https://images.unsplash.com/")}
                    loading={index === 0 ? "eager" : "lazy"}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.035]"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold tracking-[0.3px] text-[#315d4c] shadow-sm">
                    {listing.tag}
                  </span>
                  <span className="absolute right-4 top-4 rounded-full bg-[#1d2925]/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    For {listing.transaction.toLowerCase()}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[21px] font-bold tracking-[-0.7px] text-[#1d2925]">
                        {listing.price}
                      </p>
                      <p className="mt-1 text-[12px] text-[#818a85]">
                        {listing.priceLabel}
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#f1f5f1] px-2.5 py-1.5 text-[11px] font-semibold text-[#436b56]">
                      {listing.bedrooms} BHK
                    </span>
                  </div>
                  <h3 className="mt-4 truncate text-[14px] font-semibold text-[#2c3933]">
                    {listing.title}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#818a85]">
                    <MapPin size={13} className="shrink-0 text-[#779080]" />
                    <span className="truncate">
                      {listing.location}, {listing.city}
                    </span>
                  </p>
                  <div className="my-4 border-t border-[#edf0ed]" />
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#68736d]">
                      {listing.area.toLocaleString("en-IN")} sq.ft
                    </span>
                    <Link
                      href={`/property/${listing.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce6de] px-3.5 py-2 text-[12px] font-semibold text-[#315d4c] transition hover:border-[#315d4c] hover:bg-[#f4f8f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
                    >
                      View Details
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d9e1db] bg-white px-6 py-14 text-center">
            <p className="text-base font-semibold text-[#2c3933]">
              No properties found
            </p>
            <p className="mt-2 text-sm text-[#78827d]">
              Try different filters or reset them to see all available homes.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
            >
              Reset Filters
              <ArrowDown size={15} />
            </button>
          </div>
        )}
      </section>

      <footer className="border-t border-[#e8ece8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-6 text-xs text-[#78827d] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-semibold tracking-[-0.2px] text-[#315d4c]">
            nestory.
          </span>
          <span>Helping you find your next place to call home.</span>
          <span>© 2026 Nestory</span>
        </div>
      </footer>

    </main>
  );
}
