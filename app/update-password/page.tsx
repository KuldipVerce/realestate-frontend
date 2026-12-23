import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import UpdatePasswordForm from "./update-password-form";

export const metadata: Metadata = {
  title: "Reset password | Nestory",
  description: "Choose a new password for your Nestory account.",
};

export default function UpdatePasswordPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f6]">
      <SiteHeader />
      <div className="mx-auto max-w-[520px] px-5 py-12 sm:px-8 sm:py-16">
        <UpdatePasswordForm />
      </div>
    </main>
  );
}
