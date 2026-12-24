"use client";

import { useState } from "react";
import type { PropertyListing } from "@/lib/properties";
import {
  AREA_UNIT_LABELS,
  COMMERCIAL_PROPERTY_TYPE_LABELS,
  FACING_LABELS,
  FURNISHING_LABELS,
  OWNERSHIP_TYPE_LABELS,
  POSTED_BY_LABELS,
  POSSESSION_STATUS_LABELS,
  PROPERTY_AGE_LABELS,
  PROPERTY_CATEGORY_LABELS,
  RESIDENTIAL_PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";
import {
  COMMERCIAL_BUILDING_PROPERTY_TYPES,
  COMMERCIAL_PROPERTY_TYPES,
  RESIDENTIAL_PROPERTY_TYPES,
} from "@/lib/property-types";
import type {
  PropertyCategory,
  PropertyType,
} from "@/lib/property-types";

type PropertyFormFieldsProps = {
  initialValues?: Partial<PropertyListing>;
  wizardStep?: number;
};

export default function PropertyFormFields({
  initialValues,
  wizardStep,
}: PropertyFormFieldsProps) {
  const initialCategory = initialValues?.propertyCategory ?? "residential";
  const [transaction, setTransaction] = useState(
    initialValues?.transaction ?? "Buy",
  );
  const [category, setCategory] = useState<PropertyCategory>(
    initialCategory,
  );
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialValues?.propertyType ??
      (initialCategory === "residential" ? "apartment" : "office"),
  );
  const [possessionStatus, setPossessionStatus] = useState(
    initialValues?.possessionStatus ?? "",
  );

  const isLand =
    propertyType === "plot" || propertyType === "commercial_land";
  const isCommercialBuilding =
    category === "commercial" &&
    COMMERCIAL_BUILDING_PROPERTY_TYPES.includes(
      propertyType as (typeof COMMERCIAL_BUILDING_PROPERTY_TYPES)[number],
    );
  const propertyTypeOptions =
    category === "residential"
      ? RESIDENTIAL_PROPERTY_TYPES.map((type) => ({
          type,
          label: RESIDENTIAL_PROPERTY_TYPE_LABELS[type],
        }))
      : COMMERCIAL_PROPERTY_TYPES.map((type) => ({
          type,
          label: COMMERCIAL_PROPERTY_TYPE_LABELS[type],
        }));
  const labelClassName = "block text-xs font-semibold text-[#46544c]";
  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";
  const highlightedInputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#88a98f] bg-[#f4f8f5] px-3 text-sm text-[#1d2925] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";
  const isStepHidden = (step: number) =>
    wizardStep !== undefined && wizardStep !== step;

  return (
    <>
      <div className="contents" hidden={isStepHidden(1)}>
      <label className={labelClassName}>
        Listing type <span className="text-[#b64a3b]">*</span>
        <select
          className={inputClassName}
          name="transaction"
          value={transaction}
          onChange={(event) =>
            setTransaction(event.target.value as "Buy" | "Rent")
          }
          required
        >
          <option value="Buy">Buy</option>
          <option value="Rent">Rent</option>
        </select>
      </label>

      <label className={labelClassName}>
        Property category <span className="text-[#b64a3b]">*</span>
        <select
          className={inputClassName}
          name="property_category"
          value={category}
          onChange={(event) => {
            const nextCategory = event.target.value as PropertyCategory;
            setCategory(nextCategory);
            setPropertyType(
              nextCategory === "residential" ? "apartment" : "office",
            );
          }}
          required
        >
          {Object.entries(PROPERTY_CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClassName}>
        Property type <span className="text-[#b64a3b]">*</span>
        <select
          className={inputClassName}
          name="property_type"
          value={propertyType}
          onChange={(event) =>
            setPropertyType(event.target.value as PropertyType)
          }
          required
        >
          {propertyTypeOptions.map(({ type, label }) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClassName}>
        Posted by <span className="text-[#b64a3b]">*</span>
        <select
          className={inputClassName}
          name="posted_by"
          defaultValue={initialValues?.postedBy ?? "owner"}
          required
        >
          {Object.entries(POSTED_BY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      </div>

      <div className="contents" hidden={isStepHidden(3)}>
      {!isLand && !isCommercialBuilding && (
        <label className={labelClassName}>
          Bedrooms
          <select
            className={inputClassName}
            name="bedrooms"
            defaultValue={initialValues?.bedrooms || 1}
            required
          >
            {[1, 2, 3, 4].map((bedrooms) => (
              <option key={bedrooms} value={bedrooms}>
                {bedrooms} BHK
              </option>
            ))}
          </select>
        </label>
      )}

      {!isLand && (
        <label className={labelClassName}>
          {isCommercialBuilding ? "Washrooms" : "Bathrooms"}
          <input
            className={inputClassName}
            name="bathrooms"
            type="number"
            min="0"
            max="30"
            step="1"
            defaultValue={initialValues?.bathrooms ?? ""}
            placeholder="Optional"
          />
        </label>
      )}

      {!isLand && !isCommercialBuilding && (
        <>
          <label className={labelClassName}>
            Balconies
            <input
              className={inputClassName}
              name="balconies"
              type="number"
              min="0"
              max="100"
              step="1"
              defaultValue={initialValues?.balconies ?? ""}
              placeholder="Optional"
            />
          </label>
          <label className={labelClassName}>
            Furnishing
            <select
              className={inputClassName}
              name="furnishing"
              defaultValue={initialValues?.furnishing ?? ""}
            >
              <option value="">Not specified</option>
              {Object.entries(FURNISHING_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      </div>

      <div className="contents" hidden={isStepHidden(2)}>
      <label className={labelClassName}>
        Society / building name
        <input
          className={inputClassName}
          name="society_name"
          maxLength={120}
          defaultValue={initialValues?.societyName ?? ""}
          placeholder="Optional"
        />
      </label>
      <label className={labelClassName}>
        Pincode
        <input
          className={inputClassName}
          name="pincode"
          inputMode="numeric"
          maxLength={6}
          defaultValue={initialValues?.pincode ?? ""}
          placeholder="6-digit pincode"
        />
      </label>
      </div>

      <div className="contents" hidden={isStepHidden(3)}>
      <label className={labelClassName}>
        Carpet area
        <input
          className={inputClassName}
          name="carpet_area"
          type="number"
          min="0.01"
          step="any"
          defaultValue={initialValues?.carpetArea ?? ""}
          placeholder="Optional"
        />
      </label>
      <label className={labelClassName}>
        Built-up area
        <input
          className={inputClassName}
          name="built_up_area"
          type="number"
          min="0.01"
          step="any"
          defaultValue={initialValues?.builtUpArea ?? ""}
          placeholder="Optional"
        />
      </label>
      <label className={labelClassName}>
        Plot area
        <input
          className={isLand ? highlightedInputClassName : inputClassName}
          name="plot_area"
          type="number"
          min="0.01"
          step="any"
          defaultValue={initialValues?.plotArea ?? ""}
          placeholder={isLand ? "Enter the plot area" : "Optional"}
        />
      </label>
      <label className={labelClassName}>
        Area unit <span className="text-[#b64a3b]">*</span>
        <select
          className={isLand ? highlightedInputClassName : inputClassName}
          name="area_unit"
          defaultValue={initialValues?.areaUnit ?? "sqft"}
          required
        >
          {Object.entries(AREA_UNIT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClassName}>
        Other area (fallback)
        <input
          className={inputClassName}
          name="area"
          type="number"
          min="0.01"
          step="any"
          defaultValue={initialValues?.area ?? ""}
          placeholder="Use if other area fields are empty"
        />
      </label>

      <label className={labelClassName}>
        Facing
        <select
          className={isLand ? highlightedInputClassName : inputClassName}
          name="facing"
          defaultValue={initialValues?.facing ?? ""}
        >
          <option value="">Not specified</option>
          {Object.entries(FACING_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClassName}>
        Ownership type
        <select
          className={isLand ? highlightedInputClassName : inputClassName}
          name="ownership_type"
          defaultValue={initialValues?.ownershipType ?? ""}
        >
          <option value="">Not specified</option>
          {Object.entries(OWNERSHIP_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {!isLand && (
        <>
          <label className={labelClassName}>
            Floor number
            <input
              className={inputClassName}
              name="floor_number"
              type="number"
              min="-3"
              max="150"
              step="1"
              defaultValue={initialValues?.floorNumber ?? ""}
              placeholder="Optional"
            />
          </label>
          <label className={labelClassName}>
            Total floors
            <input
              className={inputClassName}
              name="total_floors"
              type="number"
              min="1"
              max="150"
              step="1"
              defaultValue={initialValues?.totalFloors ?? ""}
              placeholder="Optional"
            />
          </label>
        </>
      )}

      <label className={labelClassName}>
        Property age
        <select
          className={inputClassName}
          name="property_age"
          defaultValue={initialValues?.propertyAge ?? ""}
        >
          <option value="">Not specified</option>
          {Object.entries(PROPERTY_AGE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClassName}>
        Possession status
        <select
          className={inputClassName}
          name="possession_status"
          value={possessionStatus}
          onChange={(event) => setPossessionStatus(event.target.value)}
        >
          <option value="">Not specified</option>
          {Object.entries(POSSESSION_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {possessionStatus === "under_construction" && (
        <label className={labelClassName}>
          Possession date
          <input
            className={inputClassName}
            name="possession_date"
            type="date"
            defaultValue={initialValues?.possessionDate ?? ""}
          />
        </label>
      )}

      <label className={labelClassName}>
        Covered parking
        <input
          className={inputClassName}
          name="covered_parking"
          type="number"
          min="0"
          max="50"
          step="1"
          defaultValue={initialValues?.coveredParking ?? ""}
          placeholder="Optional"
        />
      </label>
      <label className={labelClassName}>
        Open parking
        <input
          className={inputClassName}
          name="open_parking"
          type="number"
          min="0"
          max="50"
          step="1"
          defaultValue={initialValues?.openParking ?? ""}
          placeholder="Optional"
        />
      </label>
      </div>

      <div className="contents" hidden={isStepHidden(4)}>
      {transaction === "Rent" && (
        <>
          <label className={labelClassName}>
            Security deposit (₹)
            <input
              className={inputClassName}
              name="security_deposit"
              type="number"
              min="0"
              step="0.01"
              defaultValue={initialValues?.securityDeposit ?? ""}
              placeholder="Optional"
            />
          </label>
          <label className={labelClassName}>
            Maintenance charges (₹)
            <input
              className={inputClassName}
              name="maintenance_charges"
              type="number"
              min="0"
              step="0.01"
              defaultValue={initialValues?.maintenanceCharges ?? ""}
              placeholder="Optional"
            />
          </label>
          <label className={labelClassName}>
            Available from
            <input
              className={inputClassName}
              name="available_from"
              type="date"
              defaultValue={initialValues?.availableFrom ?? ""}
            />
          </label>
        </>
      )}

      <label className={`${labelClassName} flex items-center gap-2 self-end`}>
        <input
          name="price_negotiable"
          type="checkbox"
          defaultChecked={initialValues?.priceNegotiable ?? false}
          className="h-4 w-4 rounded border-[#cbd6ce] accent-[#214f40]"
        />
        Price is negotiable
      </label>
      <label className={labelClassName}>
        RERA ID
        <input
          className={inputClassName}
          name="rera_id"
          maxLength={100}
          defaultValue={initialValues?.reraId ?? ""}
          placeholder="Optional"
        />
      </label>
      </div>
    </>
  );
}
