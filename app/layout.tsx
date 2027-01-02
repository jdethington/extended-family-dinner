import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

import { Suspense } from "react";

import ServiceWorkerRegister from "@/app/service-worker-register";
import DeletedToast from "@/components/deleted-toast";
import InstallCapture from "@/components/install-capture";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "Extended Family Dinner",
  title: {
    default: "Extended Family Dinner",
    template: "%s | Extended Family Dinner",
  },
  description:
    "Plan family dinners and gatherings: dates, hosts, RSVPs, and bring lists.",
  appleWebApp: {
    capable: true,
    title: "Family Dinner",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#9a3412",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
          {children}
        </main>
        <SiteFooter />
        <Suspense>
          <DeletedToast />
        </Suspense>
        <ServiceWorkerRegister />
        <InstallCapture />
      </body>
    </html>
  );
}
