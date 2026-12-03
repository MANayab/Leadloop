import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Leadloop — Your leads, moving forward",
    template: "%s | Leadloop",
  },
  description:
    "A simple, WhatsApp-first workspace to turn enquiries into customers and payments.",
  applicationName: "Leadloop",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
