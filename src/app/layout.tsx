import type { Metadata } from "next";
import { Poppins, Hind_Siliguri } from "next/font/google";
import { I18nProvider } from "@/lib/i18n";
import { DemoStoreProvider } from "@/lib/demo-store";
import { THEME_SCRIPT } from "@/components/toggles";
import "./globals.css";

// DESIGN.md #3. Fonts are downloaded at build time and served with the site.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AirSense BD",
  description:
    "Personal air-health for Dhaka: a Personal Danger Meter, action plans and doctor-guided breathing care. Round 1 mockup with sample data.",
};

// Each area (public site, dashboards, admin portal) brings its own layout.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} ${hindSiliguri.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <I18nProvider>
          <DemoStoreProvider>{children}</DemoStoreProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
