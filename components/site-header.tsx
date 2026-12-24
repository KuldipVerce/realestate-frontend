"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Home } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export default function SiteHeader() {
  const router = useRouter();
  const { user, isLoading, role, roleLoading, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");

    try {
      await signOut();
      router.replace("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    }
  }

  return (
    <header className="mx-auto max-w-[1320px] px-5 sm:px-8">
      <div className="flex h-[78px] items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Nestory home"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#214f40] text-white">
            <Home size={18} strokeWidth={2.2} />
          </span>
          <span className="text-[21px] font-bold tracking-[-0.8px] text-[#1d2925]">
            nestory<span className="text-[#668b72]">.</span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex items-center gap-2 sm:gap-4"
        >
          <Link
            href="/#featured-properties"
            className="hidden text-sm font-medium text-[#606b65] transition hover:text-[#214f40] sm:block"
          >
            Explore homes
          </Link>
          <Link
            href="/post-property"
            className="rounded-full bg-[#214f40] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#193d32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40] sm:px-4 sm:text-sm"
          >
            Post Property
          </Link>
          {isLoading ? (
            <span className="h-9 w-16" aria-hidden="true" />
          ) : user ? (
            <>
              <Link
                href="/my-properties"
                className="text-xs font-semibold text-[#315d4c] transition hover:text-[#193d32] sm:text-sm"
              >
                My Properties
              </Link>
              <Link
                href="/my-leads"
                className="text-xs font-semibold text-[#315d4c] transition hover:text-[#193d32] sm:text-sm"
              >
                My Leads
              </Link>
              <Link
                href="/saved"
                className="text-xs font-semibold text-[#315d4c] transition hover:text-[#193d32] sm:text-sm"
              >
                Saved
              </Link>
              {!roleLoading && role === "admin" && (
                <Link
                  href="/admin"
                  className="text-xs font-semibold text-[#315d4c] transition hover:text-[#193d32] sm:text-sm"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-[#dce6de] px-3 py-2 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] sm:px-4 sm:text-sm"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-[#dce6de] px-3 py-2 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] sm:px-4 sm:text-sm"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
      {logoutError && (
        <p role="alert" className="pb-3 text-right text-xs text-red-700">
          {logoutError}
        </p>
      )}
    </header>
  );
}
