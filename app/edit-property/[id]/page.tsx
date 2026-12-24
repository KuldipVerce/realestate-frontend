import type { Metadata } from "next";
import AuthGuard from "@/components/auth-guard";
import SiteHeader from "@/components/site-header";
import EditPropertyForm from "./edit-property-form";

export const metadata: Metadata = {
  title: "Edit property | Nviraa",
  description: "Update your property details and amenities.",
};

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AuthGuard>
      <main className="min-h-screen bg-background">
        <SiteHeader />
        <div className="mx-auto max-w-[820px] px-5 py-9 sm:px-8 sm:py-12">
          <div className="mb-7">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
              Update your listing
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground sm:text-[38px]">
              Edit property
            </h1>
          </div>
          <EditPropertyForm propertyId={id} />
        </div>
      </main>
    </AuthGuard>
  );
}
