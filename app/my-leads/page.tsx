import type { Metadata } from "next";
import { Suspense } from "react";
import AuthGuard from "@/components/auth-guard";
import SiteHeader from "@/components/site-header";
import OwnerLeadInbox from "@/components/owner-lead-inbox";

export const metadata: Metadata = {
	title: "My Leads | Nestory",
	description: "View verified inquiries for your properties.",
};

export default function MyLeadsPage() {
	return (
		<AuthGuard>
			<main className="min-h-screen bg-[#f7f8f6]">
				<SiteHeader />
				<Suspense
					fallback={
						<p className="mx-auto max-w-[1320px] px-5 py-14 text-center text-sm text-[#78827d] sm:px-8">
							Loading your lead inbox...
						</p>
					}
				>
					<OwnerLeadInbox />
				</Suspense>
			</main>
		</AuthGuard>
	);
}
