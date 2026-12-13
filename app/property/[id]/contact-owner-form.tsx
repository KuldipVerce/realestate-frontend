"use client";

import { useState, type FormEvent } from "react";

type ContactOwnerFormProps = {
  propertyTitle: string;
};

export default function ContactOwnerForm({
  propertyTitle,
}: ContactOwnerFormProps) {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-6">
      <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
        Contact owner
      </h2>
      <p className="mt-1 text-sm text-[#78827d]">
        Interested in {propertyTitle}? Send an inquiry.
      </p>

      {submitted ? (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[#d7e8dc] bg-[#f2f7f3] p-4 text-sm leading-6 text-[#315d4c]"
        >
          Thanks for your interest. This demo doesn’t send or store inquiries yet.
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-3 block font-semibold underline underline-offset-2"
          >
            Send another inquiry
          </button>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <label className="block text-xs font-semibold text-[#46544c]">
              Your name
              <input
                autoComplete="name"
                name="name"
                required
                className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm font-normal text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
                placeholder="Enter your name"
              />
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Email address
              <input
                autoComplete="email"
                name="email"
                type="email"
                required
                className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm font-normal text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
                placeholder="you@example.com"
              />
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Phone number
              <input
                autoComplete="tel"
                name="phone"
                type="tel"
                required
                className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm font-normal text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
                placeholder="+91 98765 43210"
              />
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Message
              <textarea
                name="message"
                required
                rows={4}
                defaultValue={`Hi, I’m interested in ${propertyTitle}. Please share more details.`}
                className="mt-1.5 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal leading-5 text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
              />
            </label>
            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#214f40] px-4 text-sm font-semibold text-white transition hover:bg-[#193d32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
            >
              Send inquiry
            </button>
          </form>
          <p className="mt-3 text-center text-[11px] leading-5 text-[#89938d]">
            Demo form only — your details won’t be sent to an owner.
          </p>
        </>
      )}
    </section>
  );
}
