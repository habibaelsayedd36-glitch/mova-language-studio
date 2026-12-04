import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { PwaRegister } from "@/components/pwa";
import { dirFor, normalizeLocale } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "MOVA — Learn Languages. Live More.",
  description:
    "MOVA is a premium multilingual learning platform with cinematic guides, interactive lessons, an AI tutor and real conversation practice.",
  applicationName: "MOVA",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "MOVA" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f1",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const locale = normalizeLocale(user?.uiLocale);
  const dir = dirFor(locale);

  return (
    <html lang={locale} dir={dir}>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
