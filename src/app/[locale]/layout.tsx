import { AnalyticsProvider } from "@/components/common/AnalyticsProvider";
import { CookieConsentBanner } from "@/components/common/CookieConsentBanner";
import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { isRtl } from "@/i18n/languages";
import { type Locale, routing } from "@/i18n/routing";
import "flatpickr/dist/flatpickr.css";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Outfit } from "next/font/google";
import { notFound } from "next/navigation";
import "simplebar-react/dist/simplebar.min.css";
import "swiper/css/bundle";
import "../globals.css";

const outfit = Outfit({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    template: "%s | Security Audit Platform",
    default: "Security Audit Platform | Automated Cybersecurity Audits",
  },
  description:
    "Enterprise-grade automated vulnerability auditing, OWASP scanning, and AI copilot code patch generation.",
  icons: {
    icon: "/images/favicon.ico",
  },
  openGraph: {
    title: "Security Audit Platform | Automated Cybersecurity Audits",
    description:
      "Enterprise-grade automated vulnerability auditing, OWASP scanning, and AI copilot code patch generation.",
    images: [{ url: "/images/logo/logo.svg", width: 1200, height: 630, alt: "Security Audit Platform" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Security Audit Platform | Automated Cybersecurity Audits",
    description:
      "Enterprise-grade automated vulnerability auditing, OWASP scanning, and AI copilot code patch generation.",
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html lang={locale} dir={isRtl(locale as Locale) ? "rtl" : "ltr"}>
      <body className={`${outfit.className} dark:bg-gray-900`}>
        <NextIntlClientProvider>
          <AnalyticsProvider>
            <ThemeProvider>
              <SidebarProvider>
                {children}
                <CookieConsentBanner />
              </SidebarProvider>
            </ThemeProvider>
          </AnalyticsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
