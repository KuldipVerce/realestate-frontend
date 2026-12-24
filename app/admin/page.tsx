"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Building2, FileText, ShieldCheck, Users } from "lucide-react";
import SiteHeader from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import LeadsDataTable from "@/components/admin/leads-data-table";
import PropertiesModeration from "@/components/admin/properties-moderation";
import PropertyReports from "@/components/admin/property-reports";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getLeads, type Lead } from "@/lib/leads";
import {
  getPropertiesForModeration,
  type PropertyListing,
} from "@/lib/properties";
import {
  getPropertyReports,
  type PropertyReportWithProperty,
} from "@/lib/property-engagement";

function AdminLoading() {
  return (
    <div className="space-y-5" aria-label="Loading admin panel">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl border border-border/75 bg-card"
          />
        ))}
      </div>
      <div className="h-[420px] animate-pulse rounded-2xl border border-border/75 bg-card" />
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { user, isLoading, role, roleLoading, roleError } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(true);
  const [leadsError, setLeadsError] = useState("");
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [propertiesError, setPropertiesError] = useState("");
  const [reports, setReports] = useState<PropertyReportWithProperty[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState("");

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, router, user]);

  const loadLeads = useCallback(async () => {
    if (!user || role !== "admin") {
      return;
    }

    setIsLoadingLeads(true);
    setLeadsError("");
    try {
      setLeads(await getLeads());
    } catch (error) {
      setLeadsError(
        error instanceof Error ? error.message : "Unable to load leads.",
      );
    } finally {
      setIsLoadingLeads(false);
    }
  }, [role, user]);

  const loadProperties = useCallback(async () => {
    if (!user || role !== "admin") {
      return;
    }

    setIsLoadingProperties(true);
    setPropertiesError("");
    try {
      setProperties(await getPropertiesForModeration());
    } catch (error) {
      setPropertiesError(
        error instanceof Error
          ? error.message
          : "Unable to load properties for moderation.",
      );
    } finally {
      setIsLoadingProperties(false);
    }
  }, [role, user]);

  const loadReports = useCallback(async () => {
    if (!user || role !== "admin") {
      return;
    }

    setIsLoadingReports(true);
    setReportsError("");
    try {
      setReports(await getPropertyReports());
    } catch (error) {
      setReportsError(
        error instanceof Error
          ? error.message
          : "Unable to load property reports.",
      );
    } finally {
      setIsLoadingReports(false);
    }
  }, [role, user]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const isCheckingAccess = isLoading || (Boolean(user) && roleLoading);

  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />

      <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
        {isCheckingAccess ? (
          <AdminLoading />
        ) : roleError ? (
          <section
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center"
          >
            <AlertTriangle className="mx-auto text-red-700" size={28} />
            <h1 className="mt-4 text-2xl font-semibold text-[#1d2925]">
              Admin access could not be checked
            </h1>
            <p className="mt-2 text-sm leading-6 text-red-800">{roleError}</p>
          </section>
        ) : !user ? (
          <p className="py-16 text-center text-sm text-[#78827d]">
            Redirecting to login...
          </p>
        ) : role !== "admin" ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-[#e7ebe8] bg-white p-8 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f5f1] text-[#315d4c]">
              <ShieldCheck size={24} />
            </span>
            <h1 className="mt-4 text-2xl font-semibold text-[#1d2925]">
              Access Denied
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#78827d]">
              This account does not have permission to view the admin panel.
            </p>
          </section>
        ) : (
          <>
            <div className="mb-7">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
                Property & lead management
              </p>
              <h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground sm:text-[38px]">
                Admin Panel
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Review listings, manage inquiries, and resolve property reports.
              </p>
            </div>

            <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Verified leads",
                  value: leads.filter((lead) => lead.status === "verified").length,
                  icon: Users,
                  loading: isLoadingLeads,
                },
                {
                  label: "All listings",
                  value: properties.length,
                  icon: Building2,
                  loading: isLoadingProperties,
                },
                {
                  label: "Awaiting review",
                  value: properties.filter(
                    (property) => property.moderationStatus === "pending",
                  ).length,
                  icon: ShieldCheck,
                  loading: isLoadingProperties,
                },
                {
                  label: "Open reports",
                  value: reports.length,
                  icon: FileText,
                  loading: isLoadingReports,
                },
              ].map(({ label, value, icon: Icon, loading }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-border/75 bg-card p-4 shadow-sm"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-forest-rich">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {label}
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
                      {loading ? "—" : value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Tabs defaultValue="leads">
              <TabsList aria-label="Admin sections">
                <TabsTrigger value="leads">Leads</TabsTrigger>
                <TabsTrigger value="properties">
                  Properties Moderation
                </TabsTrigger>
                <TabsTrigger value="reports">Reports</TabsTrigger>
              </TabsList>

              <TabsContent value="leads" forceMount className="mt-6">
                {leadsError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <p role="alert">{leadsError}</p>
                    <button
                      type="button"
                      onClick={() => void loadLeads()}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                    >
                      Try again
                    </button>
                  </div>
                ) : isLoadingLeads ? (
                  <AdminLoading />
                ) : (
                  <LeadsDataTable
                    leads={leads}
                    adminUserId={user.id}
                    onLeadsChange={setLeads}
                  />
                )}
              </TabsContent>

              <TabsContent value="properties" className="mt-6">
                {propertiesError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <p role="alert">{propertiesError}</p>
                    <button
                      type="button"
                      onClick={() => void loadProperties()}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                    >
                      Try again
                    </button>
                  </div>
                ) : isLoadingProperties ? (
                  <AdminLoading />
                ) : (
                  <PropertiesModeration
                    properties={properties}
                    adminUserId={user.id}
                    onPropertiesChange={setProperties}
                  />
                )}
              </TabsContent>

              <TabsContent value="reports" className="mt-6">
                {reportsError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <p role="alert">{reportsError}</p>
                    <button
                      type="button"
                      onClick={() => void loadReports()}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                    >
                      Try again
                    </button>
                  </div>
                ) : isLoadingReports ? (
                  <AdminLoading />
                ) : (
                  <PropertyReports
                    reports={reports}
                    onReportsChange={setReports}
                  />
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </main>
  );
}
