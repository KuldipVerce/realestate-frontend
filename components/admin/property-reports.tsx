"use client";

import Link from "next/link";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deletePropertyReport,
  updatePropertyReport,
  type PropertyReportWithProperty,
} from "@/lib/property-engagement";
import {
  PROPERTY_REPORT_REASON_LABELS,
  PROPERTY_REPORT_STATUS_LABELS,
} from "@/lib/property-meta";
import {
  PROPERTY_REPORT_STATUSES,
  type PropertyReportStatus,
} from "@/lib/property-types";

type ReportFilter = "all" | PropertyReportStatus;

function formatReportDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function reportStatusBadge(status: PropertyReportStatus) {
  const variant =
    status === "resolved"
      ? "secondary"
      : status === "dismissed"
        ? "destructive"
        : status === "in_review"
          ? "outline"
          : "default";

  return <Badge variant={variant}>{PROPERTY_REPORT_STATUS_LABELS[status]}</Badge>;
}

function SortHeader({
  column,
  label,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    toggleSorting: (descending?: boolean) => void;
  };
  label: string;
}) {
  const sorted = column.getIsSorted();
  const Icon =
    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(sorted === "asc")}
      className="inline-flex items-center gap-1.5 text-left"
    >
      {label}
      <Icon size={13} className="text-[#89938d]" />
    </button>
  );
}

export default function PropertyReports({
  reports,
  onReportsChange,
}: {
  reports: PropertyReportWithProperty[];
  onReportsChange: (reports: PropertyReportWithProperty[]) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<ReportFilter>("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "created_at", desc: true },
  ]);
  const [selectedReport, setSelectedReport] =
    useState<PropertyReportWithProperty | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [reportToDelete, setReportToDelete] =
    useState<PropertyReportWithProperty | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredReports = useMemo(
    () =>
      reports.filter(
        (report) => statusFilter === "all" || report.status === statusFilter,
      ),
    [reports, statusFilter],
  );

  const columns: ColumnDef<PropertyReportWithProperty>[] = [
    {
      accessorKey: "entry_no",
      header: ({ column }) => <SortHeader column={column} label="Report #" />,
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-[#315d4c]">
          #{row.original.entry_no}
        </span>
      ),
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => <SortHeader column={column} label="Received" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-[#68736d]">
          {formatReportDate(row.original.created_at)}
        </span>
      ),
    },
    {
      id: "property",
      accessorFn: (row) => row.property?.title ?? "Listing unavailable",
      header: "Property",
      cell: ({ row }) =>
        row.original.property_id && row.original.property ? (
          <Link
            href={`/property/${row.original.property_id}`}
            onClick={(event) => event.stopPropagation()}
            className="line-clamp-2 font-medium text-[#315d4c] hover:underline"
          >
            {row.original.property.title}
          </Link>
        ) : (
          <span className="text-[#78827d]">Listing unavailable</span>
        ),
    },
    {
      accessorKey: "reason",
      header: ({ column }) => <SortHeader column={column} label="Reason" />,
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[#46544c]">
          {PROPERTY_REPORT_REASON_LABELS[row.original.reason]}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => <SortHeader column={column} label="Status" />,
      cell: ({ row }) => reportStatusBadge(row.original.status),
    },
  ];

  const table = useReactTable({
    data: filteredReports,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = String(filterValue).trim().toLocaleLowerCase();
      if (!query) {
        return true;
      }
      const report = row.original;
      return [
        report.entry_no,
        report.property?.title,
        report.property?.city,
        report.property?.location,
        report.reporter_contact,
        report.reason,
        report.details,
        report.admin_notes,
      ].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase()
          .includes(query),
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  function openReport(report: PropertyReportWithProperty) {
    setSelectedReport(report);
    setAdminNotes(report.admin_notes ?? "");
    setFeedback("");
    setErrorMessage("");
  }

  function replaceReport(updatedReport: {
    id: string;
    status: PropertyReportStatus;
    admin_notes: string | null;
    updated_at: string;
  }) {
    const updatedReports = reports.map((report) =>
      report.id === updatedReport.id
        ? { ...report, ...updatedReport }
        : report,
    );
    onReportsChange(updatedReports);
    setSelectedReport((current) =>
      current?.id === updatedReport.id
        ? { ...current, ...updatedReport }
        : current,
    );
  }

  async function saveReport(changes: {
    status?: PropertyReportStatus;
    admin_notes?: string | null;
  }) {
    if (!selectedReport) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    setFeedback("");
    try {
      const updatedReport = await updatePropertyReport(
        selectedReport.id,
        changes,
      );
      replaceReport(updatedReport);
      setAdminNotes(updatedReport.admin_notes ?? "");
      setFeedback("Report updated.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update report.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDeleteReport() {
    if (!reportToDelete) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage("");
    try {
      await deletePropertyReport(reportToDelete.id);
      onReportsChange(reports.filter((report) => report.id !== reportToDelete.id));
      if (selectedReport?.id === reportToDelete.id) {
        setSelectedReport(null);
      }
      setReportToDelete(null);
      setFeedback(`Report #${reportToDelete.entry_no} deleted.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete report.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const filteredCount = table.getPrePaginationRowModel().rows.length;

  return (
    <>
      {feedback && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-[#d7e8dc] bg-[#f2f7f3] px-4 py-3 text-sm text-[#315d4c]"
        >
          {feedback}
        </p>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-sm">
        <div className="space-y-3 border-b border-border/70 p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative flex w-full min-w-[240px] max-w-md flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89938d]"
              />
              <Input
                value={globalFilter}
                onChange={(event) => table.setGlobalFilter(event.target.value)}
                placeholder="Search reports, properties, details..."
                aria-label="Search property reports"
                className="pl-9 pr-3"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-3">
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as ReportFilter)}
            >
              <SelectTrigger
                aria-label="Filter reports by status"
                className="w-full shrink-0 sm:w-[190px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {PROPERTY_REPORT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {PROPERTY_REPORT_STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table className="min-w-[780px]">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() => openReport(row.original)}
                  className="cursor-pointer"
                >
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
                  className="py-12 text-center text-sm text-[#78827d]"
                >
                  {reports.length === 0
                    ? "No property reports have been submitted."
                    : "No reports match this search or status."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ed] px-4 py-3">
          <p className="text-xs text-[#68736d]">
            {filteredCount} report{filteredCount === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#dfe5e0] text-[#536159] disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs tabular-nums text-[#68736d]">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {Math.max(table.getPageCount(), 1)}
            </span>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#dfe5e0] text-[#536159] disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <Sheet
        open={selectedReport !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedReport(null);
          }
        }}
      >
        <SheetContent className="overflow-y-auto">
          {selectedReport && (
            <>
              <div className="border-b border-[#edf0ed] px-6 pb-5 pt-7 pr-16">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Report #{selectedReport.entry_no}</Badge>
                  {reportStatusBadge(selectedReport.status)}
                </div>
                <SheetTitle className="mt-3 text-2xl font-semibold text-[#1d2925]">
                  {PROPERTY_REPORT_REASON_LABELS[selectedReport.reason]}
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-[#78827d]">
                  Received {formatReportDate(selectedReport.created_at)}
                </SheetDescription>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Reported property
                  </h3>
                  {selectedReport.property_id && selectedReport.property ? (
                    <Link
                      href={`/property/${selectedReport.property_id}`}
                      className="mt-2 inline-flex text-sm font-semibold text-[#315d4c] hover:underline"
                    >
                      {selectedReport.property.title}
                    </Link>
                  ) : (
                    <p className="mt-2 text-sm text-[#78827d]">
                      Listing unavailable
                    </p>
                  )}
                  {selectedReport.property && (
                    <p className="mt-1 text-xs text-[#78827d]">
                      {selectedReport.property.location},{" "}
                      {selectedReport.property.city}
                    </p>
                  )}
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Reporter details
                  </h3>
                  <p className="mt-2 break-all text-sm text-[#46544c]">
                    {selectedReport.reporter_contact || "No contact provided"}
                  </p>
                  <p className="mt-1 break-all text-xs text-[#78827d]">
                    User ID: {selectedReport.reporter_user_id ?? "Anonymous"}
                  </p>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Details
                  </h3>
                  <p className="mt-2 min-h-16 whitespace-pre-wrap break-words rounded-xl bg-[#f7faf7] p-4 text-sm leading-6 text-[#46544c]">
                    {selectedReport.details || "No additional details."}
                  </p>
                </section>

                <section>
                  <label
                    htmlFor="report-admin-notes"
                    className="text-xs font-bold uppercase tracking-wide text-[#89938d]"
                  >
                    Admin notes
                  </label>
                  <textarea
                    id="report-admin-notes"
                    value={adminNotes}
                    onChange={(event) => setAdminNotes(event.target.value)}
                    maxLength={4000}
                    rows={4}
                    className="mt-2 w-full resize-y rounded-xl border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm text-[#1d2925] outline-none focus:border-[#668b72]"
                    placeholder="Add internal review notes..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void saveReport({
                        admin_notes: adminNotes.trim() || null,
                      })
                    }
                    disabled={isSaving}
                    className="mt-2 h-9 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] disabled:opacity-50"
                  >
                    Save notes
                  </button>
                </section>

                {errorMessage && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
                  >
                    {errorMessage}
                  </p>
                )}
                {feedback && (
                  <p
                    role="status"
                    className="rounded-lg border border-[#d7e8dc] bg-[#f2f7f3] px-3 py-2.5 text-xs text-[#315d4c]"
                  >
                    {feedback}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#edf0ed] p-4">
                <label className="sr-only" htmlFor="report-status-update">
                  Set report status
                </label>
                <Select
                  value={selectedReport.status}
                  onValueChange={(value) =>
                    void saveReport({
                      status: value as PropertyReportStatus,
                    })
                  }
                  disabled={isSaving}
                >
                  <SelectTrigger
                    aria-label="Set report status"
                    className="col-span-2 w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_REPORT_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {PROPERTY_REPORT_STATUS_LABELS[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => setReportToDelete(selectedReport)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  Delete report
                </button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={reportToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setReportToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Delete this report?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes report #{reportToDelete?.entry_no}.
          </AlertDialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDeleteReport();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete report"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
