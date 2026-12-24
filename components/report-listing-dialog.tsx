"use client";

import { useState, type FormEvent } from "react";
import { Flag } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  PROPERTY_REPORT_REASON_LABELS,
} from "@/lib/property-meta";
import {
  PROPERTY_REPORT_REASONS,
  type PropertyReportReason,
} from "@/lib/property-types";
import { submitPropertyReport } from "@/lib/property-engagement";

const CHOOSE_REPORT_REASON = "__choose_report_reason__";

export default function ReportListingDialog({
  propertyId,
}: {
  propertyId: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<PropertyReportReason | "">("");
  const [details, setDetails] = useState("");
  const [reporterContact, setReporterContact] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (!reason) {
      setErrorMessage("Choose a reason for reporting this listing.");
      return;
    }
    if (details.trim().length > 4000) {
      setErrorMessage("Details must be 4,000 characters or fewer.");
      return;
    }
    if (reporterContact.trim().length > 254) {
      setErrorMessage("Contact information must be 254 characters or fewer.");
      return;
    }
    if (reason === "other" && details.trim().length < 5) {
      setErrorMessage("Add a few details when selecting Other.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitPropertyReport({
        property_id: propertyId,
        reason,
        details: details.trim() || null,
        reporter_contact: reporterContact.trim() || null,
      });
      setSuccessMessage("Thank you. Your report has been sent for review.");
      setReason("");
      setDetails("");
      setReporterContact("");
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit this report.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) {
            setErrorMessage("");
            setSuccessMessage("");
          }
        }}
      >
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dce6de] bg-white px-3.5 text-xs font-semibold text-[#68736d] transition hover:bg-[#f4f8f5]"
          >
            <Flag size={14} />
            Report
          </button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle className="text-xl font-semibold text-[#1d2925]">
            Report this listing
          </DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-6 text-[#68736d]">
            Tell our team what should be reviewed. Reports are visible only to
            admins.
          </DialogDescription>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-[#46544c]">
              Reason
              <Select
                value={reason || CHOOSE_REPORT_REASON}
                onValueChange={(value) =>
                  setReason(
                    value === CHOOSE_REPORT_REASON
                      ? ""
                      : (value as PropertyReportReason),
                  )
                }
                required
              >
                <SelectTrigger
                  aria-label="Report reason"
                  className="mt-1.5 h-11 w-full font-normal"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CHOOSE_REPORT_REASON}>
                    Choose a reason
                  </SelectItem>
                  {PROPERTY_REPORT_REASONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {PROPERTY_REPORT_REASON_LABELS[option]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Details
              <textarea
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                maxLength={4000}
                rows={4}
                className="mt-1.5 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal text-[#1d2925] outline-none focus:border-[#668b72]"
                placeholder="Add helpful context (optional)"
              />
            </label>
            <label className="block text-xs font-semibold text-[#46544c]">
              Contact (optional)
              <input
                value={reporterContact}
                onChange={(event) => setReporterContact(event.target.value)}
                maxLength={254}
                className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm font-normal text-[#1d2925] outline-none focus:border-[#668b72]"
                placeholder="Email or phone"
              />
            </label>
            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
              >
                {errorMessage}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-10 rounded-lg border border-[#dce6de] px-4 text-sm font-semibold text-[#315d4c]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-lg bg-[#214f40] px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Submit report"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      {successMessage && (
        <p role="status" className="mt-2 text-xs text-[#315d4c]">
          {successMessage}
        </p>
      )}
    </>
  );
}
