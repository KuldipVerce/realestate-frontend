"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordForm() {
  const [emailError, setEmailError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError("");
    setErrorMessage("");
    setStatusMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();

    if (!email || email.length > 254 || !emailPattern.test(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/update-password`,
      });

      if (error) {
        if (
          error.status === 429 ||
          error.code === "over_email_send_rate_limit"
        ) {
          setErrorMessage(
            "Too many reset requests were sent. Please wait a while before trying again.",
          );
        } else {
          setErrorMessage(
            "We couldn't send a reset link right now. Please try again.",
          );
        }
        return;
      }

      setStatusMessage(
        "If an account exists for that email, a password reset link is on its way. Check your inbox.",
      );
      form.reset();
    } catch {
      setErrorMessage(
        "We couldn't send a reset link right now. Please check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";

  return (
    <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-8">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
        Account recovery
      </p>
      <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925]">
        Forgot your password?
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#78827d]">
        Enter the email address linked to your account and we’ll send you a
        password reset link.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-xs font-semibold text-[#46544c]">
          Email
          <input
            className={inputClassName}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@example.com"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
          />
        </label>

        {emailError && (
          <p
            id="forgot-email-error"
            role="alert"
            className="text-sm text-red-700"
          >
            {emailError}
          </p>
        )}
        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p
            role="status"
            className="rounded-lg border border-[#dce6de] bg-[#f4f8f5] px-3.5 py-3 text-sm text-[#315d4c]"
          >
            {statusMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
        >
          {isSubmitting ? "Sending link..." : "Send reset link"}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-5 inline-block text-sm font-semibold text-[#315d4c] underline-offset-2 hover:underline"
      >
        Back to login
      </Link>
    </section>
  );
}
