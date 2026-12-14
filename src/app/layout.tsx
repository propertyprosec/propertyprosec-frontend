import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { NextAuthProvider } from "@/components/misc/SessionProvider";
import { getCachedServerSession } from "@/authConfig";
import React from "react";
import Script from "next/script";
import { TanstackProviders } from "@/components/misc/TanstackProvider";
import ErrorBoundary from "@/components/misc/ErrorBoundary";
import { cn } from "@/lib/utils";
import ImpersonationBanner from "@/components/misc/ImpersonationBanner";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { template: "%s | Property Sec", default: "Property Sec | Real Estate, Financing & Marketplace" },
  description:
    "Property Sec is a trusted real estate, property financing, and building marketplace platform.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCachedServerSession();

  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={cn(
          jakarta.className,
          "bg-[#F8FAFC] text-[#1A1A1A] antialiased selection:bg-primary/15 selection:text-primary min-h-screen"
        )}
      >
        <ErrorBoundary>
          <NextAuthProvider session={session as any}>
            <ImpersonationBanner />
            <TanstackProviders>{children}</TanstackProviders>
          </NextAuthProvider>
        </ErrorBoundary>
        <Toaster />
      </body>
      <Script
        src="https://js.paystack.co/v2/inline.js"
        strategy="lazyOnload"
      />
    </html>
  );
}

