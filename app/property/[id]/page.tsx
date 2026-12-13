import { dummyProperties } from "@/lib/properties";
import PropertyDetailClient from "./property-detail-client";

export const dynamicParams = true;

export function generateStaticParams() {
  return dummyProperties.map(({ id }) => ({ id }));
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialListing =
    dummyProperties.find((property) => property.id === id) ?? null;

  return <PropertyDetailClient id={id} initialListing={initialListing} />;
}
