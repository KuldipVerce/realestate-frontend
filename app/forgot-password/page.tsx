import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import ForgotPasswordForm from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password | Nestory",
  description: "Request a password reset link for your Nestory account.",
};

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f6]">
      <SiteHeader />
      <div className="mx-auto max-w-[520px] px-5 py-12 sm:px-8 sm:py-16">
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
