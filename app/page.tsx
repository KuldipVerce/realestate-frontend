import { Suspense } from "react";
import PropertyBrowse from "@/components/property-browse";

function BrowseFallback() {
	return (
		<main className="min-h-screen bg-background">
			<div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8">
				<div className="h-10 w-48 animate-pulse rounded-lg bg-secondary" />
				<div className="mt-8 h-40 animate-pulse rounded-2xl bg-card" />
				<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{Array.from({ length: 6 }, (_, index) => (
						<div
							key={index}
							className="h-80 animate-pulse rounded-2xl bg-card"
						/>
					))}
				</div>
			</div>
		</main>
	);
}

export default function HomePage() {
	return (
		<Suspense fallback={<BrowseFallback />}>
			<PropertyBrowse />
		</Suspense>
	);
}
