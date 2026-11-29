import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // French UI; English kept available (messages/en.json) for later.
  locales: ["fr", "en"],
  defaultLocale: "fr",
  localePrefix: "never",
  // Always French: do not switch on the browser's Accept-Language.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
