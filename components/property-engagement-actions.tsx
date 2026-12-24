"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import SavePropertyButton from "@/components/save-property-button";
import ReportListingDialog from "@/components/report-listing-dialog";
import type { PropertyListing } from "@/lib/properties";

export default function PropertyEngagementActions({
  listing,
}: {
  listing: PropertyListing;
}) {
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const isPublic =
    listing.listingStatus === "active" &&
    listing.moderationStatus === "approved";

  async function copyListingLink() {
    setErrorMessage("");
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("Listing link copied.");
    } catch (error) {
      setFeedback("");
      setErrorMessage(
        error instanceof Error
          ? `Unable to copy the link: ${error.message}`
          : "Unable to copy the listing link.",
      );
    }
  }

  async function shareListing() {
    setFeedback("");
    setErrorMessage("");
    const url = window.location.href;
    if (!navigator.share) {
      await copyListingLink();
      return;
    }

    try {
      await navigator.share({
        title: listing.title,
        text: `${listing.title} — ${listing.location}, ${listing.city}`,
        url,
      });
      setFeedback("Listing shared.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setErrorMessage(
        error instanceof Error
          ? `Unable to share the listing: ${error.message}`
          : "Unable to share the listing.",
      );
    }
  }

  function shareOnWhatsApp() {
    const text = `${listing.title} — ${window.location.href}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  if (!isPublic) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SavePropertyButton propertyId={listing.id} isPublic={isPublic} />
      <button
        type="button"
        onClick={() => void shareListing()}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dce6de] bg-white px-3.5 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
      >
        <Share2 size={15} />
        Share
      </button>
      <button
        type="button"
        onClick={shareOnWhatsApp}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dce6de] bg-white px-3.5 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
      >
        WhatsApp
      </button>
      <button
        type="button"
        onClick={() => void copyListingLink()}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dce6de] bg-white px-3.5 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
      >
        {feedback === "Listing link copied." ? (
          <Check size={15} />
        ) : (
          <Copy size={15} />
        )}
        Copy link
      </button>
      <ReportListingDialog propertyId={listing.id} />
      {(feedback || errorMessage) && (
        <p
          role={errorMessage ? "alert" : "status"}
          className={`w-full text-xs ${
            errorMessage ? "text-red-700" : "text-[#315d4c]"
          }`}
        >
          {errorMessage || feedback}
        </p>
      )}
    </div>
  );
}
