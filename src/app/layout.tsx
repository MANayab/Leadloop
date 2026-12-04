import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { ServiceWorkerRegistration } from "./components/service-worker-registration";

export const metadata: Metadata = {
  title: {
    default: "Leadloop (working name)",
    template: "%s | Leadloop (working name)",
  },
  description:
    "A pre-release CRM foundation for managing leads from enquiry through follow-up, quotation and payment tracking.",
  applicationName: "Leadloop (working name)",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "Leadloop (working name)",
    statusBarStyle: "default",
  },
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    type: "website",
    title: "Leadloop (working name)",
    description:
      "A pre-release CRM foundation for managing leads from enquiry through follow-up, quotation and payment tracking.",
    siteName: "Leadloop (working name)",
  },
  twitter: {
    card: "summary_large_image",
    title: "Leadloop (working name)",
    description:
      "A pre-release CRM foundation for managing leads from enquiry through follow-up, quotation and payment tracking.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f8fafc",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
