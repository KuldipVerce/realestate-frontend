"use client";

import { useState } from "react";
import { Building2, Check, Home, KeyRound, UserRound } from "lucide-react";
import type { PropertyListing } from "@/lib/properties";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const SELECT_NONE = "__none__";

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
  const [postedBy, setPostedBy] = useState(
    initialValues?.postedBy ?? "owner",
  );
  const [bedrooms, setBedrooms] = useState(
    String(initialValues?.bedrooms || 1),
  );
  const [furnishing, setFurnishing] = useState(
    initialValues?.furnishing ?? "",
  );
  const [areaUnit, setAreaUnit] = useState(
    initialValues?.areaUnit ?? "sqft",
  );
  const [facing, setFacing] = useState(initialValues?.facing ?? "");
  const [ownershipType, setOwnershipType] = useState(
    initialValues?.ownershipType ?? "",
  );
  const [propertyAge, setPropertyAge] = useState(
    initialValues?.propertyAge ?? "",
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
  const choiceClassName = (selected: boolean) =>
    `relative flex min-h-[76px] cursor-pointer flex-col justify-center gap-1.5 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-ring/30 ${
      selected
        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
        : "border-border bg-card hover:border-primary/35 hover:bg-background"
    }`;
  const isStepHidden = (step: number) =>
    wizardStep !== undefined && wizardStep !== step;

  return (
    <>
      <div className="contents" hidden={isStepHidden(1)}>
      <fieldset className="sm:col-span-2">
        <legend className={`${labelClassName} mb-2`}>
          Listing type <span className="text-[#b64a3b">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {(["Buy", "Rent"] as const).map((value) => (
            <label key={value} className={choiceClassName(transaction === value)}>
              <input
                type="radio"
                name="transaction"
                value={value}
                checked={transaction === value}
                onChange={() => setTransaction(value)}
                required
                className="sr-only"
              />
              <span className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-foreground">
                  {value === "Buy" ? <Home size={17} /> : <KeyRound size={17} />}
                  {value}
                </span>
                {transaction === value && <Check size={16} className="text-primary" />}
              </span>
              <span className="text-xs text-muted-foreground">
                {value === "Buy" ? "For sale" : "For rent"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={`${labelClassName} mb-2`}>
          Property category <span className="text-[#b64a3b">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {(["residential", "commercial"] as const).map((value) => (
            <label key={value} className={choiceClassName(category === value)}>
              <input
                type="radio"
                name="property_category"
                value={value}
                checked={category === value}
                onChange={() => {
                  setCategory(value);
                  setPropertyType(value === "residential" ? "apartment" : "office");
                }}
                required
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-1 text-sm font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  {value === "residential" ? <Home size={15} /> : <Building2 size={15} />}
                  {PROPERTY_CATEGORY_LABELS[value]}
                </span>
                {category === value && <Check size={14} className="text-primary" />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="sm:col-span-2">
        <legend className={`${labelClassName} mb-2`}>
          Property type <span className="text-[#b64a3b">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {propertyTypeOptions.map(({ type, label }) => (
            <label key={type} className={choiceClassName(propertyType === type)}>
              <input
                type="radio"
                name="property_type"
                value={type}
                checked={propertyType === type}
                onChange={() => setPropertyType(type)}
                required
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-1 text-sm font-semibold text-foreground">
                {label}
                {propertyType === type && <Check size={14} className="shrink-0 text-primary" />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className={`${labelClassName} mb-2`}>
          Posted by <span className="text-[#b64a3b">*</span>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(POSTED_BY_LABELS).map(([value, label], index) => (
            <label
              key={value}
              className={choiceClassName(postedBy === value)}
            >
              <input
                type="radio"
                name="posted_by"
                value={value}
                checked={postedBy === value}
                onChange={() => setPostedBy(value as typeof postedBy)}
                required
                className="sr-only"
              />
              <span className="flex items-center justify-center gap-1 text-xs font-semibold text-foreground">
                {index === 0 ? <UserRound size={14} /> : <Building2 size={14} />}
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      </div>

      <div className="contents" hidden={isStepHidden(3)}>
      {!isLand && !isCommercialBuilding && (
        <label className={labelClassName}>
          Bedrooms
          <Select value={bedrooms} onValueChange={setBedrooms} required>
            <SelectTrigger aria-label="Bedrooms" className={inputClassName}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
            {[1, 2, 3, 4].map((bedrooms) => (
              <SelectItem key={bedrooms} value={String(bedrooms)}>
                {bedrooms} BHK
              </SelectItem>
            ))}
            </SelectContent>
          </Select>
          <input type="hidden" name="bedrooms" value={bedrooms} />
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
            <Select
              value={furnishing || SELECT_NONE}
              onValueChange={(value) =>
                setFurnishing(value === SELECT_NONE ? "" : value)
              }
            >
              <SelectTrigger aria-label="Furnishing" className={inputClassName}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_NONE}>Not specified</SelectItem>
                {Object.entries(FURNISHING_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input type="hidden" name="furnishing" value={furnishing} />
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
        <Select
          value={areaUnit}
          onValueChange={(value) => setAreaUnit(value as typeof areaUnit)}
          required
        >
          <SelectTrigger
            aria-label="Area unit"
            className={isLand ? highlightedInputClassName : inputClassName}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(AREA_UNIT_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="area_unit" value={areaUnit} />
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
        <Select
          value={facing || SELECT_NONE}
          onValueChange={(value) => setFacing(value === SELECT_NONE ? "" : value)}
        >
          <SelectTrigger
            aria-label="Facing"
            className={isLand ? highlightedInputClassName : inputClassName}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>Not specified</SelectItem>
            {Object.entries(FACING_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="facing" value={facing} />
      </label>
      <label className={labelClassName}>
        Ownership type
        <Select
          value={ownershipType || SELECT_NONE}
          onValueChange={(value) =>
            setOwnershipType(value === SELECT_NONE ? "" : value)
          }
        >
          <SelectTrigger
            aria-label="Ownership type"
            className={isLand ? highlightedInputClassName : inputClassName}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>Not specified</SelectItem>
            {Object.entries(OWNERSHIP_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="ownership_type" value={ownershipType} />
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
        <Select
          value={propertyAge || SELECT_NONE}
          onValueChange={(value) =>
            setPropertyAge(value === SELECT_NONE ? "" : value)
          }
        >
          <SelectTrigger aria-label="Property age" className={inputClassName}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>Not specified</SelectItem>
            {Object.entries(PROPERTY_AGE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="property_age" value={propertyAge} />
      </label>
      <label className={labelClassName}>
        Possession status
        <Select
          value={possessionStatus || SELECT_NONE}
          onValueChange={(value) =>
            setPossessionStatus(value === SELECT_NONE ? "" : value)
          }
        >
          <SelectTrigger
            aria-label="Possession status"
            className={inputClassName}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>Not specified</SelectItem>
            {Object.entries(POSSESSION_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
              {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input
          type="hidden"
          name="possession_status"
          value={possessionStatus}
        />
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
