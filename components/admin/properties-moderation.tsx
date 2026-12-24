"use client";

import Link from "next/link";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import PropertyLifecycleBadges from "@/components/property-lifecycle-badges";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteModeratedProperty,
  updatePropertyModeration,
  type PropertyListing,
} from "@/lib/properties";
import {
  AREA_UNIT_LABELS,
  FURNISHING_LABELS,
  LISTING_STATUS_LABELS,
  MODERATION_STATUS_LABELS,
  OWNERSHIP_TYPE_LABELS,
  POSSESSION_STATUS_LABELS,
  POSTED_BY_LABELS,
  PROPERTY_CATEGORY_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";
import type {
  ListingStatus,
  ModerationStatus,
  PropertyCategory,
} from "@/lib/property-types";

type PropertiesModerationProps = {
  properties: PropertyListing[];
  adminUserId: string;
  onPropertiesChange: (
    update: (properties: PropertyListing[]) => PropertyListing[],
  ) => void;
};

type FilterValue<T extends string> = "all" | T;

const moderationFilterOptions: Array<FilterValue<ModerationStatus>> = [
  "all",
  "pending",
  "approved",
  "rejected",
];
const listingFilterOptions: Array<FilterValue<ListingStatus>> = [
  "all",
  "draft",
  "active",
  "paused",
  "sold",
  "rented",
];

function formatPrice(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

function formatDate(value: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function getPropertySearchText(property: PropertyListing): string {
  return [
    property.title,
    property.city,
    property.location,
    property.societyName,
    property.reraId,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export default function PropertiesModeration({
  properties,
  adminUserId,
  onPropertiesChange,
}: PropertiesModerationProps) {
  const [moderationFilter, setModerationFilter] =
    useState<FilterValue<ModerationStatus>>("all");
  const [listingFilter, setListingFilter] =
    useState<FilterValue<ListingStatus>>("all");
  const [transactionFilter, setTransactionFilter] =
    useState<FilterValue<"Buy" | "Rent">>("all");
  const [categoryFilter, setCategoryFilter] =
    useState<FilterValue<PropertyCategory>>("all");
  const [excludeDrafts, setExcludeDrafts] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [selectedProperty, setSelectedProperty] =
    useState<PropertyListing | null>(null);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const counts = useMemo(
    () => ({
      total: properties.length,
      pending: properties.filter(
        (property) =>
          property.moderationStatus === "pending" &&
          property.listingStatus !== "draft",
      ).length,
      approved: properties.filter(
        (property) => property.moderationStatus === "approved",
      ).length,
      rejected: properties.filter(
        (property) => property.moderationStatus === "rejected",
      ).length,
      verified: properties.filter((property) => property.isVerified).length,
    }),
    [properties],
  );

  const filteredProperties = useMemo(() => {
    const search = globalSearch.trim().toLowerCase();
    return properties.filter((property) => {
      if (search && !getPropertySearchText(property).includes(search)) {
        return false;
      }
      if (
        moderationFilter !== "all" &&
        property.moderationStatus !== moderationFilter
      ) {
        return false;
      }
      if (listingFilter !== "all" && property.listingStatus !== listingFilter) {
        return false;
      }
      if (transactionFilter !== "all" && property.transaction !== transactionFilter) {
        return false;
      }
      if (categoryFilter !== "all" && property.propertyCategory !== categoryFilter) {
        return false;
      }
      if (excludeDrafts && property.listingStatus === "draft") {
        return false;
      }
      return true;
    });
  }, [
    categoryFilter,
    excludeDrafts,
    globalSearch,
    listingFilter,
    moderationFilter,
    properties,
    transactionFilter,
  ]);

  function setKpiFilter(
    filter: "all" | ModerationStatus | "verified",
  ) {
    setListingFilter("all");
    setCategoryFilter("all");
    setTransactionFilter("all");
    setGlobalSearch("");
    setExcludeDrafts(filter === "pending");
    if (filter === "verified") {
      setModerationFilter("all");
      setVerifiedOnly(true);
      return;
    }
    setVerifiedOnly(false);
    setModerationFilter(filter);
  }

  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const kpiFilteredProperties = useMemo(
    () =>
      verifiedOnly
        ? filteredProperties.filter((property) => property.isVerified)
        : filteredProperties,
    [filteredProperties, verifiedOnly],
  );

  const columns = useMemo<ColumnDef<PropertyListing>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Property",
        cell: ({ row }) => (
          <div className="min-w-[220px]">
            <p className="font-semibold text-[#1d2925]">
              {row.original.title}
            </p>
            <p className="mt-1 text-xs text-[#78827d]">
              {row.original.city} · {row.original.location}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "transaction",
        header: "Type",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-sm text-[#46544c]">
            {row.original.transaction}
            {row.original.propertyType
              ? ` · ${PROPERTY_TYPE_LABELS[row.original.propertyType]}`
              : ""}
          </span>
        ),
      },
      {
        accessorKey: "priceValue",
        header: "Price",
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-semibold text-[#214f40]">
            {formatPrice(row.original.priceValue)}
          </span>
        ),
      },
      {
        accessorKey: "moderationStatus",
        header: "Status",
        cell: ({ row }) => (
          <PropertyLifecycleBadges property={row.original} />
        ),
        enableSorting: false,
      },
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-[#68736d]">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "details",
        header: "",
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openProperty(row.original)}
          >
            Details
          </Button>
        ),
        enableSorting: false,
      },
    ],
    [],
  );

  const table = useReactTable({
    data: kpiFilteredProperties,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  function openProperty(property: PropertyListing) {
    setSelectedProperty(property);
    setNotes(property.moderationNotes ?? "");
    setErrorMessage("");
    setFeedbackMessage("");
  }

  function applyUpdatedProperty(property: PropertyListing) {
    onPropertiesChange((current) =>
      current.map((item) => (item.id === property.id ? property : item)),
    );
    setSelectedProperty(property);
    setNotes(property.moderationNotes ?? "");
  }

  async function saveModeration(
    changes: Parameters<typeof updatePropertyModeration>[1],
    successMessage: string,
  ) {
    if (!selectedProperty || isSaving) {
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    setFeedbackMessage("");
    try {
      const property = await updatePropertyModeration(
        selectedProperty.id,
        changes,
      );
      applyUpdatedProperty(property);
      setFeedbackMessage(successMessage);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update property moderation.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function approveProperty() {
    void saveModeration(
      {
        moderationStatus: "approved",
        moderationNotes: notes.trim() || null,
        reviewedAt: new Date().toISOString(),
        reviewedBy: adminUserId,
      },
      "Property approved.",
    );
  }

  function rejectProperty() {
    const reason = notes.trim();
    if (reason.length < 5 || reason.length > 500) {
      setErrorMessage("Enter a rejection reason between 5 and 500 characters.");
      return;
    }
    void saveModeration(
      {
        moderationStatus: "rejected",
        moderationNotes: reason,
        isVerified: false,
        reviewedAt: new Date().toISOString(),
        reviewedBy: adminUserId,
        ...(selectedProperty?.tag === "Verified" ? { tag: "New listing" } : {}),
      },
      "Property rejected. The reason is saved for the owner.",
    );
  }

  function toggleVerified() {
    if (!selectedProperty) {
      return;
    }
    const isVerified = !selectedProperty.isVerified;
    void saveModeration(
      {
        isVerified,
        tag: isVerified ? "Verified" : "New listing",
      },
      isVerified ? "Property marked as verified." : "Verification removed.",
    );
  }

  async function deleteProperty() {
    if (!selectedProperty || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setErrorMessage("");
    setFeedbackMessage("");
    try {
      await deleteModeratedProperty(selectedProperty.id);
      onPropertiesChange((current) =>
        current.filter((property) => property.id !== selectedProperty.id),
      );
      setSelectedProperty(null);
      setDeleteDialogOpen(false);
      setFeedbackMessage("Property deleted.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete property.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const kpis = [
    { label: "Total", value: counts.total, filter: "all" as const },
    {
      label: "Pending Review",
      value: counts.pending,
      filter: "pending" as const,
    },
    { label: "Approved", value: counts.approved, filter: "approved" as const },
    { label: "Rejected", value: counts.rejected, filter: "rejected" as const },
    { label: "Verified", value: counts.verified, filter: "verified" as const },
  ];

  return (
    <section className="space-y-5">
      {feedbackMessage && (
        <p
          role="status"
          className="rounded-xl border border-[#d7e8dc] bg-[#f2f7f3] px-4 py-3 text-sm text-[#315d4c]"
        >
          {feedbackMessage}
        </p>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
            const active = kpi.filter === "verified"
              ? verifiedOnly
              : !verifiedOnly &&
                moderationFilter === kpi.filter &&
                excludeDrafts === (kpi.filter === "pending");
          return (
            <button
              type="button"
              key={kpi.label}
              onClick={() => setKpiFilter(kpi.filter)}
              className={`rounded-2xl border bg-card p-4 text-left shadow-sm transition hover:border-gold/50 ${
                active ? "border-primary ring-2 ring-primary/15" : "border-border/75"
              }`}
            >
              <span className="text-xs font-medium text-[#78827d]">
                {kpi.label}
              </span>
              <span className="mt-2 block text-2xl font-semibold text-[#1d2925]">
                {kpi.value}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <div className="space-y-3 border-b border-border/70 p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative flex w-full min-w-[240px] max-w-md flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#98a29b]"
              />
              <Input
                value={globalSearch}
                onChange={(event) => setGlobalSearch(event.target.value)}
                placeholder="Search title, city, location..."
                aria-label="Search properties"
                className="pl-9"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-3">
            <Select
              value={moderationFilter}
              onValueChange={(value) => {
                setModerationFilter(
                  value as FilterValue<ModerationStatus>,
                );
                setVerifiedOnly(false);
                setExcludeDrafts(false);
              }}
            >
              <SelectTrigger
                aria-label="Filter by moderation status"
                className="w-full shrink-0 sm:w-[200px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All moderation statuses</SelectItem>
                {moderationFilterOptions
                  .filter(
                    (status): status is ModerationStatus => status !== "all",
                  )
                  .map((status) => (
                    <SelectItem key={status} value={status}>
                      {MODERATION_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Select
              value={listingFilter}
              onValueChange={(value) => {
                setListingFilter(value as FilterValue<ListingStatus>);
                setVerifiedOnly(false);
                setExcludeDrafts(false);
              }}
            >
              <SelectTrigger
                aria-label="Filter by listing status"
                className="w-full shrink-0 sm:w-[180px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All listing statuses</SelectItem>
                {listingFilterOptions
                  .filter((status): status is ListingStatus => status !== "all")
                  .map((status) => (
                    <SelectItem key={status} value={status}>
                      {LISTING_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Select
              value={transactionFilter}
              onValueChange={(value) => {
                setTransactionFilter(
                  value as FilterValue<"Buy" | "Rent">,
                );
                setVerifiedOnly(false);
              }}
            >
              <SelectTrigger
                aria-label="Filter by transaction"
                className="w-full shrink-0 sm:w-[150px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Buy and Rent</SelectItem>
                <SelectItem value="Buy">Buy</SelectItem>
                <SelectItem value="Rent">Rent</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={categoryFilter}
              onValueChange={(value) => {
                setCategoryFilter(
                  value as FilterValue<PropertyCategory>,
                );
                setVerifiedOnly(false);
              }}
            >
              <SelectTrigger
                aria-label="Filter by property category"
                className="w-full shrink-0 sm:w-[180px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="residential">
                  {PROPERTY_CATEGORY_LABELS.residential}
                </SelectItem>
                <SelectItem value="commercial">
                  {PROPERTY_CATEGORY_LABELS.commercial}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[1100px]">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {header.column.getIsSorted() === "asc" ? (
                            <ArrowUp size={13} />
                          ) : header.column.getIsSorted() === "desc" ? (
                            <ArrowDown size={13} />
                          ) : (
                            <ArrowUpDown size={13} />
                          )}
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-28 text-center text-sm text-[#78827d]"
                  >
                    No properties match these filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ed] px-4 py-3">
          <label className="flex items-center gap-2 text-xs text-[#68736d]">
            Rows per page
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(value) => table.setPageSize(Number(value))}
            >
              <SelectTrigger aria-label="Rows per page" className="h-9 w-[76px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
              {[10, 25, 50].map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
              </SelectContent>
            </Select>
          </label>
          <div className="flex items-center gap-2 text-xs text-[#68736d]">
            <span>
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {Math.max(table.getPageCount(), 1)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft size={15} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      </div>

      <Sheet
        open={Boolean(selectedProperty)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProperty(null);
            setErrorMessage("");
          }
        }}
      >
        {selectedProperty && (
          <SheetContent className="overflow-y-auto p-6 sm:p-8">
            <div className="pr-10">
              <SheetTitle className="text-xl font-semibold text-[#1d2925]">
                {selectedProperty.title}
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-[#78827d]">
                {selectedProperty.city} · {selectedProperty.location}
              </SheetDescription>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <PropertyLifecycleBadges property={selectedProperty} />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {selectedProperty.gallery.slice(0, 6).map((image, index) => (
                <img
                  key={`${image}-${index}`}
                  src={image}
                  alt={`${selectedProperty.title} photo ${index + 1}`}
                  className="h-24 w-full rounded-lg border border-[#edf0ed] object-cover"
                />
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-[#f7f8f6] p-4 text-sm">
              <Spec label="Price" value={selectedProperty.price} />
              <Spec
                label="Transaction"
                value={selectedProperty.transaction}
              />
              <Spec
                label="Category"
                value={
                  selectedProperty.propertyCategory
                    ? PROPERTY_CATEGORY_LABELS[
                        selectedProperty.propertyCategory
                      ]
                    : null
                }
              />
              <Spec
                label="Property type"
                value={
                  selectedProperty.propertyType
                    ? PROPERTY_TYPE_LABELS[selectedProperty.propertyType]
                    : null
                }
              />
              <Spec
                label="Area"
                value={`${selectedProperty.area.toLocaleString("en-IN")} ${
                  AREA_UNIT_LABELS[selectedProperty.areaUnit ?? "sqft"]
                }`}
              />
              {selectedProperty.bedrooms > 0 && (
                <Spec label="Bedrooms" value={selectedProperty.bedrooms} />
              )}
              <Spec label="Bathrooms" value={selectedProperty.bathrooms} />
              <Spec
                label="Furnishing"
                value={
                  selectedProperty.furnishing
                    ? FURNISHING_LABELS[selectedProperty.furnishing]
                    : null
                }
              />
              <Spec
                label="Ownership"
                value={
                  selectedProperty.ownershipType
                    ? OWNERSHIP_TYPE_LABELS[selectedProperty.ownershipType]
                    : null
                }
              />
              <Spec
                label="Possession"
                value={
                  selectedProperty.possessionStatus
                    ? POSSESSION_STATUS_LABELS[
                        selectedProperty.possessionStatus
                      ]
                    : null
                }
              />
              <Spec
                label="Posted by"
                value={
                  selectedProperty.postedBy
                    ? POSTED_BY_LABELS[selectedProperty.postedBy]
                    : null
                }
              />
              <Spec label="RERA ID" value={selectedProperty.reraId} />
              <Spec
                label="Created"
                value={formatDate(selectedProperty.createdAt)}
              />
              <Spec
                label="Last reviewed"
                value={formatDate(selectedProperty.reviewedAt)}
              />
            </div>

            <Link
              href={`/property/${selectedProperty.id}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] hover:underline"
            >
              Open property page <ExternalLink size={15} />
            </Link>

            {selectedProperty.reraId && (
              <p className="mt-3 inline-flex rounded-full border border-[#d7e8dc] bg-[#f2f7f3] px-3 py-1 text-xs font-semibold text-[#315d4c]">
                RERA ID: {selectedProperty.reraId}
              </p>
            )}

            <div className="mt-6">
              <label
                htmlFor="moderation-notes"
                className="text-sm font-semibold text-[#1d2925]"
              >
                Moderation notes / rejection reason
              </label>
              <textarea
                id="moderation-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={500}
                rows={4}
                className="mt-2 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2 text-sm text-[#1d2925] outline-none focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
                placeholder="Add internal notes or a concise reason for rejection."
              />
              <p className="mt-1 text-right text-xs text-[#78827d]">
                {notes.length}/500
              </p>
              {errorMessage && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {errorMessage}
                </p>
              )}
              {feedbackMessage && (
                <p role="status" className="mt-2 text-sm text-[#315d4c]">
                  {feedbackMessage}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={isSaving}
                onClick={approveProperty}
              >
                Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={rejectProperty}
              >
                Reject
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={toggleVerified}
              >
                <ShieldCheck size={15} />
                {selectedProperty.isVerified
                  ? "Remove Verified"
                  : "Toggle Verified"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() =>
                  void saveModeration(
                    { moderationNotes: notes.trim() || null },
                    "Moderation notes saved.",
                  )
                }
              >
                Save Notes
              </Button>
            </div>

            <div className="mt-7 border-t border-[#edf0ed] pt-5">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={() => setDeleteDialogOpen(true)}
                className="border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 size={15} />
                Delete Property
              </Button>
            </div>
          </SheetContent>
        )}
      </Sheet>

      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Delete this property?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the listing and cannot be undone.
          </AlertDialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void deleteProperty();
              }}
              className="disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting ? "Deleting..." : "Delete Property"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Spec({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return (
    <div>
      <p className="text-[11px] font-medium text-[#78827d]">{label}</p>
      <p className="mt-1 font-semibold text-[#1d2925]">{value}</p>
    </div>
  );
}
