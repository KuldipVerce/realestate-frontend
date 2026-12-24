import type { Metadata } from "next";
import { Check } from "lucide-react";
import SiteHeader from "@/components/site-header";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Login or sign up | Nviraa",
  description: "Sign in to manage your property listings on Nviraa.",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <div className="px-4 py-10 sm:px-6 md:py-16">
        <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border/75 bg-card shadow-luxury lg:grid-cols-12">
          <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#164130] via-[#0F2F22] to-[#0A2017] p-10 text-ivory lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(ellipse at 75% 14%, rgb(184 147 82 / 20%), transparent 42%), linear-gradient(rgb(247 244 238 / 5%) 1px, transparent 1px), linear-gradient(90deg, rgb(247 244 238 / 5%) 1px, transparent 1px)",
                backgroundSize: "auto, 56px 56px, 56px 56px",
              }}
            />
            <div className="relative max-w-sm">
              <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                A considered way to find home
              </p>
              <h2 className="font-display text-4xl font-medium leading-tight tracking-tight">
                Find a place that feels like yours.
              </h2>
              <div className="my-7 h-px w-12 bg-[#B89352]/70" />
              <ul className="space-y-4 text-sm text-ivory/80">
                {[
                  "Thoughtfully verified listings",
                  "Admin-screened buyer inquiries",
                  "A direct inbox, without the noise",
                ].map((point) => (
                  <li key={point} className="flex items-center gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#B89352]/15 text-gold">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <p className="relative inline-flex w-fit items-center gap-2 rounded-full border border-gold/25 bg-white/5 px-3 py-1.5 text-[10px] font-medium tracking-wide text-ivory/65">
              <span className="size-1.5 rounded-full bg-gold" />
              A more considered property search
            </p>
          </aside>
          <div className="flex flex-col justify-center bg-card p-6 sm:p-10 md:p-12 lg:col-span-7">
            <div className="mx-auto w-full max-w-md">
              <LoginForm />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
