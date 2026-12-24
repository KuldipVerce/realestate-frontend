import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth-provider";
import { SavedPropertiesProvider } from "@/components/saved-properties-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nestory — Find a place to call home",
  description:
    "Explore thoughtfully selected homes for sale and rent across India's favourite cities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AuthProvider>
          <SavedPropertiesProvider>{children}</SavedPropertiesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
