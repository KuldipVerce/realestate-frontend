import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";
import PostPropertyForm from "./post-property-form";

export const metadata: Metadata = {
  title: "Post a property | Nestory",
  description: "Share your property with people looking for their next home.",
};

export default function PostPropertyPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f6]">
      <header className="border-b border-[#e7ebe8] bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1100px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="Nestory home" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#214f40] text-white">
              <Home size={18} />
            </span>
            <span className="text-[20px] font-bold tracking-[-0.8px] text-[#1d2925]">
              nestory<span className="text-[#668b72]">.</span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] transition hover:text-[#193d32]"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[820px] px-5 py-9 sm:px-8 sm:py-12">
        <div className="mb-7">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
            List your property
          </p>
          <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[38px]">
            Find the right people for your place.
          </h1>
          <p className="mt-3 max-w-[600px] text-sm leading-6 text-[#78827d]">
            Add a few details and your property will appear in the home listings.
          </p>
        </div>
        <PostPropertyForm />
      </div>
    </main>
  );
}
