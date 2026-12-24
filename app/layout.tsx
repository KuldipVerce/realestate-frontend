import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import SiteFooter from "@/components/site-footer";
import { MotionProvider } from "@/components/motion/motion-provider";
import { SavedPropertiesProvider } from "@/components/saved-properties-provider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nviraa — Find a place to call home",
  description:
    "Explore thoughtfully selected homes for sale and rent across India's favourite cities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${plusJakarta.variable}`}
    >
      <body className="bg-background font-sans text-foreground antialiased">
        <AuthProvider>
          <MotionProvider>
            <SavedPropertiesProvider>
              {children}
              <SiteFooter />
            </SavedPropertiesProvider>
          </MotionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
