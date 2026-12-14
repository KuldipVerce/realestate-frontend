import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Login or sign up | Nestory",
  description: "Sign in to manage your property listings on Nestory.",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f6]">
      <SiteHeader />
      <div className="mx-auto max-w-[520px] px-5 py-12 sm:px-8 sm:py-16">
        <LoginForm />
      </div>
    </main>
  );
}
