"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { submitLead } from "@/lib/leads";

type ContactOwnerFormProps = {
  propertyId: string;
  propertyTitle: string;
};

export default function ContactOwnerForm({
  propertyId,
  propertyTitle,
}: ContactOwnerFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isSubmittingRef = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    },
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current || isCoolingDown) {
      return;
    }
    setErrorMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const fullName = String(formData.get("full_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (fullName.length < 2 || fullName.length > 120) {
      setErrorMessage("Enter your name (2 to 120 characters).");
      return;
    }
    const normalizedPhone = phone.replace(/[\s().-]/g, "");
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(normalizedPhone)) {
      setErrorMessage(
        "Enter a valid 10-digit Indian mobile number, with or without +91.",
      );
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage("Enter a valid email address.");
      return;
    }
    if (message.length > 4000) {
      setErrorMessage("Message must be 4,000 characters or fewer.");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await submitLead({
        property_id: propertyId,
        property_title: propertyTitle,
        full_name: fullName,
        phone,
        email,
        message,
      });
      form.reset();
      setSubmitted(true);
      setIsCoolingDown(true);
      cooldownTimerRef.current = setTimeout(() => {
        setIsCoolingDown(false);
        cooldownTimerRef.current = null;
      }, 2000);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to send inquiry.",
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm font-normal text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";

  return (
    <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-6">
      <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
        Enquire / Contact Owner
      </h2>
      <p className="mt-1 text-sm text-[#78827d]">
        Interested in {propertyTitle}? Send an inquiry.
      </p>

      {submitted ? (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[#d7e8dc] bg-[#f2f7f3] p-4 text-sm leading-6 text-[#315d4c]"
        >
          Your inquiry has been sent. The property owner can now follow up with
          you.
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-3 block font-semibold underline underline-offset-2"
          >
            Send another inquiry
          </button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="mt-5 space-y-3"
        >
          <label className="block text-xs font-semibold text-[#46544c]">
            Your name
            <input
              autoComplete="name"
              name="full_name"
              required
              minLength={2}
              maxLength={120}
              className={inputClassName}
              placeholder="Enter your name"
            />
          </label>
          <label className="block text-xs font-semibold text-[#46544c]">
            Email address
            <input
              autoComplete="email"
              name="email"
              type="email"
              maxLength={254}
              className={inputClassName}
              placeholder="Optional"
            />
          </label>
          <label className="block text-xs font-semibold text-[#46544c]">
            Phone number
            <input
              autoComplete="tel"
              name="phone"
              type="tel"
              required
              maxLength={20}
              className={inputClassName}
              placeholder="+91 98765 43210"
            />
          </label>
          <label className="block text-xs font-semibold text-[#46544c]">
            Message
            <textarea
              name="message"
              maxLength={4000}
              rows={4}
              defaultValue={`Hi, I’m interested in ${propertyTitle}. Please share more details.`}
              className="mt-1.5 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal leading-5 text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
            />
          </label>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-800"
            >
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isCoolingDown}
            className="flex h-11 w-full items-center justify-center rounded-lg bg-[#214f40] px-4 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
          >
            {isSubmitting
              ? "Sending inquiry..."
              : isCoolingDown
                ? "Please wait..."
                : "Send inquiry"}
          </button>
        </form>
      )}
    </section>
  );
}
