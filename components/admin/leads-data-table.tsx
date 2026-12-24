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
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Eye,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  deleteLead,
  getLeadStatusLabel,
  updateLeadNotes,
  updateLeadReview,
  type Lead,
} from "@/lib/leads";
import {
  exportLeads,
  type LeadExportFormat,
  type LeadExportScope,
} from "@/lib/export-leads";
import type { LeadStatus } from "@/lib/supabase";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LEAD_TYPE_LABELS,
  PREFERRED_VISIT_SLOT_LABELS,
} from "@/lib/property-meta";
import type { LeadType } from "@/lib/property-types";

type LeadsDataTableProps = {
  leads: Lead[];
  adminUserId: string;
  onLeadsChange: (leads: Lead[]) => void;
};

type StatusFilter = "all" | LeadStatus;
type TypeFilter = "all" | LeadType;

const pageSizeOptions = [10, 25, 50];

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

function leadStatusBadge(status: LeadStatus) {
  const variant =
    status === "verified"
      ? "secondary"
      : status === "false_lead"
        ? "destructive"
        : "outline";

  return (
    <Badge
      variant={variant}
      className="inline-flex shrink-0 whitespace-nowrap"
    >
      {getLeadStatusLabel(status)}
    </Badge>
  );
}

function getDateBound(date: string, endOfDay = false): number | null {
  if (!date) {
    return null;
  }
  const parsed = new Date(`${date}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
}

export default function LeadsDataTable({
  leads,
  adminUserId,
  onLeadsChange,
}: LeadsDataTableProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "created_at", desc: true },
  ]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState("");
  const [exportError, setExportError] = useState("");

  const counts = useMemo(
    () => ({
      total: leads.length,
      unverified: leads.filter((lead) => lead.status === "unverified").length,
      verified: leads.filter((lead) => lead.status === "verified").length,
      false_lead: leads.filter((lead) => lead.status === "false_lead").length,
    }),
    [leads],
  );

  const filteredByStatusAndDate = useMemo(() => {
    const from = getDateBound(dateFrom);
    const to = getDateBound(dateTo, true);

    return leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && lead.lead_type !== typeFilter) {
        return false;
      }

      const createdAt = new Date(lead.created_at).getTime();
      if (from !== null && createdAt < from) {
        return false;
      }
      if (to !== null && createdAt > to) {
        return false;
      }
      return true;
    });
  }, [dateFrom, dateTo, leads, statusFilter, typeFilter]);

  const columns: ColumnDef<Lead>[] = [
      {
        accessorKey: "entry_no",
        header: ({ column }) => (
          <SortHeader column={column} label="Entry #" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-[#315d4c]">
            #{row.original.entry_no}
          </span>
        ),
      },
      {
        accessorKey: "lead_type",
        header: "Type",
        cell: ({ row }) => (
          <Badge
            variant={row.original.lead_type === "site_visit" ? "secondary" : "outline"}
            className="inline-flex shrink-0 whitespace-nowrap"
          >
            {LEAD_TYPE_LABELS[row.original.lead_type]}
          </Badge>
        ),
      },
      {
        accessorKey: "preferred_visit_date",
        header: "Visit",
        cell: ({ row }) =>
          row.original.lead_type === "site_visit" &&
          row.original.preferred_visit_date ? (
            <div className="min-w-[140px] text-xs text-[#68736d]">
              <p>
                {new Date(
                  `${row.original.preferred_visit_date}T00:00:00`,
                ).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              {row.original.preferred_visit_slot && (
                <p className="mt-1 text-[10px]">
                  {PREFERRED_VISIT_SLOT_LABELS[
                    row.original.preferred_visit_slot
                  ]}
                </p>
              )}
            </div>
          ) : (
            <span className="text-xs text-[#89938d]">—</span>
          ),
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => <SortHeader column={column} label="Date" />,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-[#68736d]">
            {formatDate(row.original.created_at)}
          </span>
        ),
      },
      {
        id: "full_name",
        accessorKey: "full_name",
        header: ({ column }) => <SortHeader column={column} label="Name & Contact" />,
        cell: ({ row }) => (
          <div className="min-w-[170px]">
            <p className="font-semibold text-[#2c3933]">
              {row.original.full_name}
            </p>
            <p className="mt-0.5 text-xs text-[#78827d]">
              {row.original.email}
            </p>
            <p className="mt-0.5 text-xs text-[#78827d]">
              {row.original.phone}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "property_title",
        header: "Property",
        cell: ({ row }) => (
          <div className="max-w-[230px]">
            {row.original.property_id ? (
              <Link
                href={`/property/${row.original.property_id}`}
                onClick={(event) => event.stopPropagation()}
                className="line-clamp-2 font-medium text-[#315d4c] hover:underline"
              >
                {row.original.property_title}
              </Link>
            ) : (
              <span className="line-clamp-2">{row.original.property_title}</span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => <SortHeader column={column} label="Status" />,
        cell: ({ row }) => leadStatusBadge(row.original.status),
      },
      {
        id: "actions",
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const lead = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for lead ${lead.entry_no}`}
                  onClick={(event) => event.stopPropagation()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#68736d] transition hover:bg-[#edf2ed] hover:text-[#1d2925]"
                >
                  <MoreHorizontal size={17} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => openLead(lead)}>
                  <Eye size={15} /> View details
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => void saveStatus(lead, "verified")}
                >
                  <ShieldCheck size={15} /> Mark verified
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => void saveStatus(lead, "false_lead")}
                  className="text-red-700 focus:text-red-800"
                >
                  <ShieldCheck size={15} /> Mark false / fake
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => void saveStatus(lead, "unverified")}
                >
                  Mark unverified
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setLeadToDelete(lead)}
                  className="text-red-700 focus:bg-red-50 focus:text-red-800"
                >
                  <Trash2 size={15} /> Delete lead
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
  ];

  function replaceLead(updatedLead: Lead) {
    onLeadsChange(
      leads.map((lead) => (lead.id === updatedLead.id ? updatedLead : lead)),
    );
    setSelectedLead((current) =>
      current?.id === updatedLead.id ? updatedLead : current,
    );
  }

  function openLead(lead: Lead) {
    setSelectedLead(lead);
    setAdminNotes(lead.admin_notes ?? "");
    setFeedback("");
    setErrorMessage("");
  }

  async function saveStatus(lead: Lead, status: LeadStatus) {
    setIsSavingReview(true);
    setFeedback("");
    setErrorMessage("");
    try {
      const updatedLead = await updateLeadReview(
        lead.id,
        adminUserId,
        status,
        selectedLead?.id === lead.id ? adminNotes : lead.admin_notes ?? "",
      );
      replaceLead(updatedLead);
      setAdminNotes(updatedLead.admin_notes ?? "");
      setFeedback(`Lead #${lead.entry_no} marked ${getLeadStatusLabel(status)}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update lead status.",
      );
    } finally {
      setIsSavingReview(false);
    }
  }

  async function saveNotes() {
    if (!selectedLead) {
      return;
    }
    setIsSavingReview(true);
    setFeedback("");
    setErrorMessage("");
    try {
      const updatedLead = await updateLeadNotes(selectedLead.id, adminNotes);
      replaceLead(updatedLead);
      setFeedback("Admin notes saved.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save admin notes.",
      );
    } finally {
      setIsSavingReview(false);
    }
  }

  async function confirmDelete() {
    if (!leadToDelete) {
      return;
    }
    setIsDeleting(true);
    setErrorMessage("");
    try {
      await deleteLead(leadToDelete.id);
      onLeadsChange(leads.filter((lead) => lead.id !== leadToDelete.id));
      if (selectedLead?.id === leadToDelete.id) {
        setSelectedLead(null);
      }
      setFeedback(`Lead #${leadToDelete.entry_no} deleted.`);
      setLeadToDelete(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete lead.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const table = useReactTable({
    data: filteredByStatusAndDate,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = String(filterValue).trim().toLocaleLowerCase();
      if (!query) {
        return true;
      }
      const lead = row.original;
      return [
        lead.entry_no,
        lead.full_name,
        lead.phone,
        lead.email,
        lead.property_title,
        lead.message,
        lead.lead_type,
        lead.preferred_visit_date,
        lead.preferred_visit_slot,
      ].some((value) => String(value ?? "").toLocaleLowerCase().includes(query));
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const filteredLeads = table
    .getPrePaginationRowModel()
    .rows.map((row) => row.original);

  async function handleExport(
    scope: LeadExportScope,
    format: LeadExportFormat,
  ) {
    const records = scope === "filtered" ? filteredLeads : leads;
    if (records.length === 0 || isExporting) {
      return;
    }

    setIsExporting(true);
    setExportFeedback("");
    setExportError("");
    try {
      const filename = await exportLeads(records, scope, format);
      setExportFeedback(`${records.length} leads exported to ${filename}.`);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Unable to export leads.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  const kpis: {
    id: StatusFilter;
    label: string;
    count: number;
    tone: string;
  }[] = [
    { id: "all", label: "Total leads", count: counts.total, tone: "text-[#214f40]" },
    { id: "unverified", label: "Unverified", count: counts.unverified, tone: "text-amber-700" },
    { id: "verified", label: "Verified", count: counts.verified, tone: "text-emerald-700" },
    { id: "false_lead", label: "False / Fake", count: counts.false_lead, tone: "text-red-700" },
  ];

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
      {exportFeedback && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-[#d7e8dc] bg-[#f2f7f3] px-4 py-3 text-sm text-[#315d4c]"
        >
          {exportFeedback}
        </p>
      )}
      {isExporting && (
        <p role="status" className="mb-4 text-sm text-[#68736d]">
          Preparing lead export…
        </p>
      )}
      {exportError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {exportError}
        </p>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.id}
            type="button"
            aria-pressed={statusFilter === kpi.id}
            onClick={() => setStatusFilter(kpi.id)}
            className={`rounded-2xl border bg-white p-4 text-left shadow-[0_2px_8px_rgba(25,48,37,0.025)] transition hover:-translate-y-0.5 hover:shadow-md ${
              statusFilter === kpi.id
                ? "border-[#668b72] ring-2 ring-[#668b72]/15"
                : "border-[#e7ebe8]"
            }`}
          >
            <span className="text-xs font-semibold text-[#78827d]">
              {kpi.label}
            </span>
            <span className={`mt-2 block text-3xl font-semibold ${kpi.tone}`}>
              {kpi.count}
            </span>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-sm">
        <div className="space-y-3 border-b border-border/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative flex w-full min-w-[240px] max-w-md flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#89938d]"
              />
              <Input
                value={globalFilter}
                onChange={(event) => table.setGlobalFilter(event.target.value)}
                placeholder="Search name, phone, email, property..."
                aria-label="Search leads"
                className="pl-9 pr-9"
              />
              {globalFilter && (
                <button
                  type="button"
                  onClick={() => table.setGlobalFilter("")}
                  aria-label="Clear lead search"
                  className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                >
                  <X size={15} />
                </button>
              )}
            </label>

            <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dfe5e0] bg-white px-3 text-xs font-semibold text-[#46544c] transition hover:bg-[#f7faf7]"
                  >
                    Columns <ChevronDown size={14} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {table
                    .getAllColumns()
                    .filter((column) => column.getCanHide())
                    .map((column) => (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        checked={column.getIsVisible()}
                        onCheckedChange={column.toggleVisibility}
                      >
                        {column.id === "entry_no"
                          ? "Entry #"
                          : column.id === "created_at"
                            ? "Date"
                            : column.id === "lead_type"
                              ? "Type"
                              : column.id === "preferred_visit_date"
                                ? "Visit"
                                : column.id === "full_name"
                                  ? "Name & Contact"
                                  : column.id === "property_title"
                                    ? "Property"
                                    : column.id === "status"
                                      ? "Status"
                                      : column.id}
                      </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatusFilter("all");
                  setTypeFilter("all");
                  setDateFrom("");
                  setDateTo("");
                  setGlobalFilter("");
                }}
              >
                Reset Filters
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={leads.length === 0 || isExporting}
                  >
                    <Download size={15} />
                    Export ({filteredLeads.length}/{leads.length})
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-64">
                  <DropdownMenuItem
                    disabled={filteredLeads.length === 0 || isExporting}
                    onSelect={() => void handleExport("filtered", "xlsx")}
                  >
                    {isExporting ? "Preparing export..." : "Export Filtered as Excel (.xlsx)"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={filteredLeads.length === 0 || isExporting}
                    onSelect={() => void handleExport("filtered", "csv")}
                  >
                    Export Filtered as CSV (.csv)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={leads.length === 0 || isExporting}
                    onSelect={() => void handleExport("all", "xlsx")}
                  >
                    Export All as Excel (.xlsx)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={leads.length === 0 || isExporting}
                    onSelect={() => void handleExport("all", "csv")}
                  >
                    Export All as CSV (.csv)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-3">
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-full shrink-0 text-xs font-medium sm:w-[150px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="unverified">Unverified</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="false_lead">False / Fake</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={typeFilter}
              onValueChange={(value) => setTypeFilter(value as TypeFilter)}
            >
              <SelectTrigger
                aria-label="Filter by lead type"
                className="w-full shrink-0 text-xs font-medium sm:w-[150px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All lead types</SelectItem>
                <SelectItem value="inquiry">Inquiry</SelectItem>
                <SelectItem value="site_visit">Site visit</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">From</span>
              <label className="relative">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#89938d]"
                />
                <Input
                  type="date"
                  aria-label="From date"
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
                  className="w-[155px] shrink-0 pl-8 pr-2 text-xs"
                />
              </label>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">To</span>
              <label className="relative">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#89938d]"
                />
                <Input
                  type="date"
                  aria-label="To date"
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                  className="w-[155px] shrink-0 pl-8 pr-2 text-xs"
                />
              </label>
            </div>
          </div>
        </div>

        <Table className="min-w-[1000px]">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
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
              </tr>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  tabIndex={0}
                  onClick={() => openLead(row.original)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openLead(row.original);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      onClick={
                        cell.column.id === "actions"
                          ? (event) => event.stopPropagation()
                          : undefined
                      }
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length}
                  className="px-6 py-16 text-center"
                >
                  <p className="font-semibold text-[#2c3933]">
                    {leads.length === 0 ? "No leads yet" : "No matching leads"}
                  </p>
                  <p className="mt-1 text-sm text-[#78827d]">
                    {leads.length === 0
                      ? "Property inquiries will appear here."
                      : "Try changing the search or filters."}
                  </p>
                </td>
              </tr>
            )}
          </TableBody>
        </Table>

        <div className="flex flex-col gap-3 border-t border-[#edf0ed] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#78827d]" aria-live="polite">
            {table.getFilteredRowModel().rows.length === 0
              ? "0 rows"
              : `Showing ${
                  table.getState().pagination.pageIndex *
                    table.getState().pagination.pageSize +
                  1
                }–${Math.min(
                  (table.getState().pagination.pageIndex + 1) *
                    table.getState().pagination.pageSize,
                  table.getFilteredRowModel().rows.length,
                )} of ${table.getFilteredRowModel().rows.length} leads`}
          </p>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <label className="flex items-center gap-2 text-xs text-[#68736d]">
              Rows per page
              <Select
                value={String(table.getState().pagination.pageSize)}
                onValueChange={(value) => table.setPageSize(Number(value))}
              >
                <SelectTrigger aria-label="Rows per page" className="h-8 w-[72px] px-2 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
                </SelectContent>
              </Select>
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#dfe5e0] text-[#536159] transition hover:bg-[#f1f5f1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-16 text-center text-xs tabular-nums text-[#68736d]">
                {table.getState().pagination.pageIndex + 1} /{" "}
                {Math.max(table.getPageCount(), 1)}
              </span>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#dfe5e0] text-[#536159] transition hover:bg-[#f1f5f1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <Sheet
        open={selectedLead !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLead(null);
          }
        }}
      >
        <SheetContent className="overflow-y-auto">
          {selectedLead && (
            <>
              <div className="border-b border-[#edf0ed] px-6 pb-5 pt-7 pr-16">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Entry #{selectedLead.entry_no}</Badge>
                  {leadStatusBadge(selectedLead.status)}
                </div>
                <SheetTitle className="mt-3 text-2xl font-semibold text-[#1d2925]">
                  {selectedLead.full_name}
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-[#78827d]">
                  Received {formatDate(selectedLead.created_at)}
                </SheetDescription>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Contact
                  </h3>
                  <div className="mt-3 space-y-2 text-sm">
                    <p>
                      <a
                        href={`tel:${selectedLead.phone.replace(/[^\d+]/g, "")}`}
                        className="font-medium text-[#315d4c] hover:underline"
                      >
                        {selectedLead.phone}
                      </a>
                    </p>
                    <p>
                      {selectedLead.email ? (
                        <a
                          href={`mailto:${selectedLead.email}`}
                          className="font-medium text-[#315d4c] hover:underline"
                        >
                          {selectedLead.email}
                        </a>
                      ) : (
                        <span className="text-[#78827d]">Email not provided</span>
                      )}
                    </p>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Property
                  </h3>
                  {selectedLead.property_id ? (
                    <Link
                      href={`/property/${selectedLead.property_id}`}
                      className="mt-2 inline-flex text-sm font-semibold text-[#315d4c] hover:underline"
                    >
                      {selectedLead.property_title}
                    </Link>
                  ) : (
                    <p className="mt-2 text-sm text-[#2c3933]">
                      {selectedLead.property_title}
                    </p>
                  )}
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Message
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap rounded-xl bg-[#f7faf7] p-4 text-sm leading-6 text-[#46544c]">
                    {selectedLead.message}
                  </p>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Request type
                  </h3>
                  <p className="mt-2 text-sm font-medium text-[#2c3933]">
                    {LEAD_TYPE_LABELS[selectedLead.lead_type]}
                  </p>
                  {selectedLead.lead_type === "site_visit" && (
                    <p className="mt-1 text-sm text-[#68736d]">
                      Preferred visit:{" "}
                      {selectedLead.preferred_visit_date
                        ? new Date(
                            `${selectedLead.preferred_visit_date}T00:00:00`,
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Not provided"}
                      {selectedLead.preferred_visit_slot &&
                        ` · ${PREFERRED_VISIT_SLOT_LABELS[selectedLead.preferred_visit_slot]}`}
                    </p>
                  )}
                </section>

                <section>
                  <label
                    htmlFor="admin-notes"
                    className="text-xs font-bold uppercase tracking-wide text-[#89938d]"
                  >
                    Admin notes
                  </label>
                  <textarea
                    id="admin-notes"
                    value={adminNotes}
                    onChange={(event) => setAdminNotes(event.target.value)}
                    maxLength={4000}
                    rows={4}
                    placeholder="Add internal review notes..."
                    className="mt-2 w-full resize-y rounded-xl border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
                  />
                  <button
                    type="button"
                    onClick={() => void saveNotes()}
                    disabled={isSavingReview}
                    className="mt-2 h-9 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:opacity-50"
                  >
                    Save notes
                  </button>
                </section>

                <section className="rounded-xl border border-[#edf0ed] p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#89938d]">
                    Audit metadata
                  </h3>
                  <dl className="mt-3 space-y-2 text-xs">
                    <AuditRow label="Created" value={formatDate(selectedLead.created_at)} />
                    <AuditRow label="Updated" value={formatDate(selectedLead.updated_at)} />
                    <AuditRow label="Verified at" value={formatDate(selectedLead.verified_at)} />
                    <AuditRow label="Verified by" value={selectedLead.verified_by ?? "—"} />
                  </dl>
                </section>

                {errorMessage && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-800"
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

              <div className="grid grid-cols-3 gap-2 border-t border-[#edf0ed] p-4">
                <button
                  type="button"
                  disabled={isSavingReview}
                  onClick={() => void saveStatus(selectedLead, "unverified")}
                  className="h-10 rounded-lg border border-[#dce6de] px-2 text-xs font-semibold text-[#536159] transition hover:bg-[#f4f8f5] disabled:opacity-50"
                >
                  Unverified
                </button>
                <button
                  type="button"
                  disabled={isSavingReview}
                  onClick={() => void saveStatus(selectedLead, "verified")}
                  className="h-10 rounded-lg bg-[#214f40] px-2 text-xs font-semibold text-white transition hover:bg-[#193d32] disabled:opacity-50"
                >
                  Verify
                </button>
                <button
                  type="button"
                  disabled={isSavingReview}
                  onClick={() => void saveStatus(selectedLead, "false_lead")}
                  className="h-10 rounded-lg bg-red-700 px-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                >
                  False / Fake
                </button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={leadToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setLeadToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
          <AlertDialogDescription>
            Lead #{leadToDelete?.entry_no} and its review notes will be
            permanently deleted. This cannot be undone.
          </AlertDialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete lead"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SortHeader({
  column,
  label,
}: {
  column: {
    getCanSort: () => boolean;
    getIsSorted: () => false | "asc" | "desc";
    getToggleSortingHandler: () => ((event: unknown) => void) | undefined;
  };
  label: string;
}) {
  const sort = column.getIsSorted();
  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      disabled={!column.getCanSort()}
      className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-[#315d4c] disabled:cursor-default"
    >
      {label}
      {sort ? (
        <span aria-label={sort === "asc" ? "ascending" : "descending"}>
          {sort === "asc" ? "↑" : "↓"}
        </span>
      ) : (
        <ChevronsUpDown size={13} className="opacity-50" />
      )}
    </button>
  );
}

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-[#78827d]">{label}</dt>
      <dd className="break-all text-right font-medium text-[#46544c]">
        {value}
      </dd>
    </div>
  );
}
