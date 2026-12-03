import { getThemeInitScript } from "@mono/hooks";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/app-config";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Applies the stored theme before first paint (no light flash for dark-mode users). */}
        {/* next/script, not a raw <script>: React warns when a client render of this layout
            meets a <script> tag (it would never run there). beforeInteractive still inlines it
            into the initial HTML, ahead of hydration. */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: getThemeInitScript() }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
