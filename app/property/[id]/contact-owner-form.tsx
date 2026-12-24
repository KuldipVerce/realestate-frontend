"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { submitLead } from "@/lib/leads";
import {
  PREFERRED_VISIT_SLOTS,
  type LeadType,
  type PreferredVisitSlot,
} from "@/lib/property-types";
import { PREFERRED_VISIT_SLOT_LABELS } from "@/lib/property-meta";
import { motion } from "motion/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ContactOwnerFormProps = {
  propertyId: string;
  propertyTitle: string;
};

const CHOOSE_VISIT_SLOT = "__choose_visit_slot__";

export default function ContactOwnerForm({
  propertyId,
  propertyTitle,
}: ContactOwnerFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [leadType, setLeadType] = useState<LeadType>("inquiry");
  const [submittedLeadType, setSubmittedLeadType] =
    useState<LeadType>("inquiry");
  const [visitDate, setVisitDate] = useState("");
  const [visitSlot, setVisitSlot] = useState<PreferredVisitSlot | "">("");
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

  const localToday = new Date(
    Date.now() - new Date().getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 10);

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
    if (leadType === "site_visit") {
      if (!visitDate || visitDate < localToday) {
        setErrorMessage("Choose today or a future date for the site visit.");
        return;
      }
      if (
        !PREFERRED_VISIT_SLOTS.some((slot) => slot === visitSlot)
      ) {
        setErrorMessage("Choose a preferred time slot for the site visit.");
        return;
      }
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
        lead_type: leadType,
        preferred_visit_date:
          leadType === "site_visit" ? visitDate : null,
        preferred_visit_slot:
          leadType === "site_visit" && visitSlot ? visitSlot : null,
      });
      setSubmittedLeadType(leadType);
      form.reset();
      setLeadType("inquiry");
      setVisitDate("");
      setVisitSlot("");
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
    <section
      id="property-inquiry"
      className="overflow-hidden rounded-2xl border border-border/75 border-t-2 border-t-gold bg-card p-5 shadow-luxury sm:p-6"
    >
      <h2 className="font-display text-xl font-semibold tracking-[-0.5px] text-foreground">
        Enquire / Contact Owner
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Interested in {propertyTitle}? Send an inquiry.
      </p>

      {submitted ? (
        <div
          role="status"
          className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-6 text-primary"
        >
          Your{" "}
          {submittedLeadType === "site_visit" ? "site visit request" : "inquiry"}{" "}
          has been sent. The property owner can now follow up with you.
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
          <div
            className="grid grid-cols-2 rounded-xl bg-secondary/70 p-1"
            role="group"
            aria-label="Choose inquiry type"
          >
            {(["inquiry", "site_visit"] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={leadType === type}
                onClick={() => {
                  setLeadType(type);
                  setErrorMessage("");
                }}
                className={`relative h-10 rounded-lg text-xs font-semibold transition ${
                  leadType === type
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {leadType === type && (
                  <motion.span
                    layoutId="contact-type-indicator"
                    className="absolute inset-0 rounded-lg bg-card shadow-sm"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <span className="relative z-10">
                {type === "inquiry" ? "General inquiry" : "Request a visit"}
                </span>
              </button>
            ))}
          </div>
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
          {leadType === "site_visit" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#46544c]">
                Preferred visit date
                <input
                  type="date"
                  name="preferred_visit_date"
                  min={localToday}
                  required
                  value={visitDate}
                  onChange={(event) => setVisitDate(event.target.value)}
                  className={inputClassName}
                />
              </label>
              <label className="block text-xs font-semibold text-[#46544c]">
                Preferred time
                <Select
                  value={visitSlot || CHOOSE_VISIT_SLOT}
                  onValueChange={(value) =>
                    setVisitSlot(
                      value === CHOOSE_VISIT_SLOT
                        ? ""
                        : (value as PreferredVisitSlot),
                    )
                  }
                  required
                >
                  <SelectTrigger
                    aria-label="Preferred time"
                    className={inputClassName}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CHOOSE_VISIT_SLOT}>
                      Choose a slot
                    </SelectItem>
                    {PREFERRED_VISIT_SLOTS.map((slot) => (
                      <SelectItem key={slot} value={slot}>
                        {PREFERRED_VISIT_SLOT_LABELS[slot]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <input
                  type="hidden"
                  name="preferred_visit_slot"
                  value={visitSlot}
                />
              </label>
            </div>
          )}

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
              ? leadType === "site_visit"
                ? "Sending visit request..."
                : "Sending inquiry..."
              : isCoolingDown
                ? "Please wait..."
                : leadType === "site_visit"
                  ? "Request site visit"
                  : "Send inquiry"}
          </button>
        </form>
      )}
    </section>
  );
}
