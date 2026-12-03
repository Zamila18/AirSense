import type { Metadata } from "next";
import { Inter, Anek_Bangla } from "next/font/google";
import { I18nProvider } from "@/lib/i18n";
import { DemoStoreProvider } from "@/lib/demo-store";
import "./globals.css";

// DESIGN.md #3. English uses the device's SF Pro on Apple devices (SF Pro's licence
// doesn't allow serving it as a web font), with Inter as the look-alike everywhere else.
// Bangla uses Anek Bangla. Both web fonts are downloaded at build time and served with the site.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Bengali subset only, so it covers Bangla letters and leaves Latin text to SF Pro / Inter.
const anekBangla = Anek_Bangla({
  variable: "--font-anek-bangla",
  subsets: ["bengali"],
});

export const metadata: Metadata = {
  title: "AirSense",
  description:
    "Personal air-health for Dhaka: a Personal Danger Meter, action plans and doctor-guided breathing care. Round 1 mockup with sample data.",
};

// Each area (public site, dashboards, admin portal) brings its own layout.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: smooth scrolling for hash links (/#map), but not on route changes.
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${anekBangla.variable} antialiased`} suppressHydrationWarning>
      <body>
        <I18nProvider>
          <DemoStoreProvider>{children}</DemoStoreProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
