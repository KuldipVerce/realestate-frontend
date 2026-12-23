"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import LeadsDataTable from "@/components/admin/leads-data-table";
import { getLeads, type Lead } from "@/lib/leads";

function AdminLoading() {
  return (
    <div className="space-y-5" aria-label="Loading admin leads">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl border border-[#e7ebe8] bg-white"
          />
        ))}
      </div>
      <div className="h-[420px] animate-pulse rounded-2xl border border-[#e7ebe8] bg-white" />
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { user, isLoading, role, roleLoading, roleError } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(true);
  const [leadsError, setLeadsError] = useState("");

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

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const isCheckingAccess = isLoading || (Boolean(user) && roleLoading);

  return (
    <main className="min-h-screen bg-[#f7f8f6]">
      <div className="border-b border-[#e7ebe8] bg-white">
        <SiteHeader />
      </div>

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
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
                Lead management
              </p>
              <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[38px]">
                Admin Panel
              </h1>
              <p className="mt-2 text-sm text-[#78827d]">
                Review, verify, and manage property inquiries.
              </p>
            </div>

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
          </>
        )}
      </div>
    </main>
  );
}
