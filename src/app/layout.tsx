import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MetricFlow — YouTube analytics workspace",
    template: "%s · MetricFlow",
  },
  description:
    "Sign in with Google and grant read-only YouTube access in a focused analytics workspace.",
  applicationName: "MetricFlow",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#2563EB",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
