import type { Metadata } from "next";
import AuthGuard from "@/components/auth-guard";
import SiteHeader from "@/components/site-header";
import SavedPropertiesPage from "@/components/saved-properties-page";

export const metadata: Metadata = {
  title: "Saved Properties | Nestory",
  description: "Return to the properties you saved.",
};

export default function SavedPage() {
  return (
    <AuthGuard redirectTo="/login?next=%2Fsaved">
      <main className="min-h-screen bg-[#f7f8f6]">
        <SiteHeader />
        <SavedPropertiesPage />
      </main>
    </AuthGuard>
  );
}
