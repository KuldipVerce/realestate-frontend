"use client";

import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { motion } from "motion/react";
import type { MouseEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { useSavedProperties } from "@/components/saved-properties-provider";

type SavePropertyButtonProps = {
  propertyId: string;
  isPublic: boolean;
  className?: string;
};

export default function SavePropertyButton({
  propertyId,
  isPublic,
  className = "",
}: SavePropertyButtonProps) {
  const router = useRouter();
  const { user } = useAuth();
  const {
    references,
    isLoaded,
    loadError,
    toggleSavedProperty,
    isPending,
  } = useSavedProperties();

  if (!isPublic) {
    return null;
  }

  const isSaved = references.some(
    (reference) => reference.property_id === propertyId,
  );
  const isBusy = !isLoaded || Boolean(loadError) || isPending(propertyId);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }

    void toggleSavedProperty(propertyId);
  }

  return (
    <button
      type="button"
      aria-label={isSaved ? "Remove from saved properties" : "Save property"}
      aria-pressed={isSaved}
      title={isSaved ? "Remove from saved properties" : "Save property"}
      disabled={isBusy}
      onClick={handleClick}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-background/85 text-primary shadow-sm backdrop-blur-md transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <motion.span
        key={isSaved ? "saved" : "unsaved"}
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 520, damping: 22 }}
        className={isSaved ? "text-gold" : ""}
      >
        <Heart
          size={18}
          className={isSaved ? "fill-current" : ""}
          aria-hidden="true"
        />
      </motion.span>
    </button>
  );
}
