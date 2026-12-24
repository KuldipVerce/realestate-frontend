import type { Metadata } from "next";
import PostPropertyForm from "./post-property-form";
import AuthGuard from "@/components/auth-guard";
import SiteHeader from "@/components/site-header";

export const metadata: Metadata = {
  title: "Post a property | Nestory",
  description: "Share your residential or commercial property listing.",
};

export default function PostPropertyPage() {
  return (
    <AuthGuard>
      <main className="min-h-screen bg-[#f7f8f6]">
        <SiteHeader />

        <div className="mx-auto max-w-[820px] px-5 py-9 sm:px-8 sm:py-12">
          <div className="mb-7">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
              List your property
            </p>
            <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[38px]">
              Find the right people for your place.
            </h1>
            <p className="mt-3 max-w-[600px] text-sm leading-6 text-[#78827d]">
              Share your property in six guided steps. New listings go public
              only after admin approval.
            </p>
          </div>
          <PostPropertyForm />
        </div>
      </main>
    </AuthGuard>
  );
}
