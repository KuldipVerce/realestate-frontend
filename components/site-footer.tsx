"use client";

import Link from "next/link";
import BrandMark from "@/components/brand-mark";
import { useAuth } from "@/components/auth-provider";

const linkClassName =
  "text-sm text-ivory/75 transition-colors hover:text-gold focus-visible:text-ivory";

export default function SiteFooter() {
  const { user, isLoading, role, roleLoading } = useAuth();
  const showPlatformLinks =
    !isLoading && (!user || (!roleLoading && role === "admin"));

  return (
    <footer className="border-t border-[#B89352]/25 bg-forest-deep text-ivory">
      <div className="mx-auto max-w-[1320px] px-5 pb-8 pt-12 sm:px-8 sm:pt-16">
        <div
          className={`grid gap-10 border-b border-gold/30 pb-10 md:gap-8 ${
            showPlatformLinks
              ? "md:grid-cols-[1.4fr_1fr_1fr_1fr]"
              : "md:grid-cols-[1.4fr_1fr_1fr]"
          }`}
        >
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="Nviraa home"
              className="inline-flex items-center gap-3"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/40 bg-forest-rich text-gold">
                <BrandMark className="h-7 w-7" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-[-0.06em]">
                Nviraa
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-ivory/70">
              A considered way to find the place that feels like yours.
            </p>
          </div>

          <FooterColumn title="Explore">
            <Link href="/?transaction=Buy" className={linkClassName}>
              Buy
            </Link>
            <Link href="/?transaction=Rent" className={linkClassName}>
              Rent
            </Link>
            <Link href="/?category=commercial" className={linkClassName}>
              Commercial
            </Link>
            <Link href="/saved" className={linkClassName}>
              Saved properties
            </Link>
          </FooterColumn>

          <FooterColumn title="For owners">
            <Link href="/post-property" className={linkClassName}>
              Post Property
            </Link>
            <Link href="/my-properties" className={linkClassName}>
              My Properties
            </Link>
            <Link href="/my-leads" className={linkClassName}>
              My Leads
            </Link>
          </FooterColumn>

          {showPlatformLinks && (
            <FooterColumn title="Platform">
              {!user && !isLoading && (
                <Link href="/login" className={linkClassName}>
                  Login
                </Link>
              )}
              {user && (
                <Link href="/admin" className={linkClassName}>
                  Admin
                </Link>
              )}
            </FooterColumn>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-ivory/55 sm:flex-row sm:items-center sm:justify-between">
          <span>Thoughtful homes, considered living.</span>
          <span>© {new Date().getFullYear()} Nviraa</span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <nav aria-label={`${title} links`} className="flex flex-col items-start gap-3">
      <h2 className="mb-1 font-display text-base text-ivory">{title}</h2>
      {children}
    </nav>
  );
}
