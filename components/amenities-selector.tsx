"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";

export const COMMON_AMENITIES = [
  "Parking",
  "Lift",
  "Power Backup",
  "Gym",
  "Swimming Pool",
  "24x7 Security",
  "CCTV",
  "Garden/Park",
  "Clubhouse",
  "Wi-Fi",
  "Water Supply",
  "Gas Pipeline",
  "AC",
] as const;

type AmenitiesSelectorProps = {
  selectedAmenities: string[];
  onChange: (amenities: string[]) => void;
};

function isSelected(amenities: string[], amenity: string): boolean {
  return amenities.some(
    (selected) => selected.toLocaleLowerCase() === amenity.toLocaleLowerCase(),
  );
}

export default function AmenitiesSelector({
  selectedAmenities,
  onChange,
}: AmenitiesSelectorProps) {
  const [customAmenity, setCustomAmenity] = useState("");

  function toggleAmenity(amenity: string) {
    if (isSelected(selectedAmenities, amenity)) {
      onChange(
        selectedAmenities.filter(
          (selected) =>
            selected.toLocaleLowerCase() !== amenity.toLocaleLowerCase(),
        ),
      );
      return;
    }

    onChange([...selectedAmenities, amenity]);
  }

  function addCustomAmenity() {
    const amenity = customAmenity.trim();
    if (!amenity) {
      return;
    }

    if (!isSelected(selectedAmenities, amenity)) {
      onChange([...selectedAmenities, amenity]);
    }
    setCustomAmenity("");
  }

  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-xs font-semibold text-[#46544c]">
        Amenities
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {COMMON_AMENITIES.map((amenity) => {
          const selected = isSelected(selectedAmenities, amenity);
          return (
            <button
              key={amenity}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleAmenity(amenity)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                selected
                  ? "border-[#315d4c] bg-[#eaf1eb] text-[#315d4c]"
                  : "border-[#dfe5e0] bg-white text-[#68736d] hover:border-[#9db3a3]"
              }`}
            >
              {amenity}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          value={customAmenity}
          onChange={(event) => setCustomAmenity(event.target.value)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustomAmenity();
            }
          }}
          maxLength={60}
          aria-label="Custom amenity"
          placeholder="Add a custom amenity"
          className="h-10 min-w-0 flex-1 rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
        />
        <button
          onClick={addCustomAmenity}
          type="button"
          disabled={!customAmenity.trim()}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={14} />
          Add
        </button>
      </div>

      {selectedAmenities.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Selected amenities">
          {selectedAmenities.map((amenity) => (
            <span
              key={amenity}
              className="inline-flex items-center gap-1 rounded-full bg-[#214f40] py-1 pl-3 pr-1 text-xs font-medium text-white"
            >
              {amenity}
              <button
                type="button"
                aria-label={`Remove ${amenity}`}
                onClick={() => toggleAmenity(amenity)}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-white/20"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </fieldset>
  );
}
