/**
 * Central Festival & Institution Configuration
 * ---------------------------------------------------------------------------
 * Edit this file to customize your institution name, festival branding,
 * dates, contact details, and color palette across the entire platform.
 */

export interface FestivalBrandConfig {
  tenantSlug: string;
  defaultTenantId: string;
  institution: {
    name: string;
    nameArabic: string;
    shortName: string;
  };
  festival: {
    name: string;
    edition: string;
    fullTitle: string;
    tagline: string;
    arabicGreeting: string;
    description: string;
    startDateIso: string;
    endDateIso: string;
    datesConfirmed: boolean;
    stats: {
      days: number;
      stages: number;
      programs: number;
      teams: number;
    };
  };
  domain: string;
  contact: {
    address: string;
    phone: string;
    email: string;
    mapsUrl: string;
    socials: {
      instagram?: string;
      youtube?: string;
      whatsapp?: string;
      website?: string;
    };
  };
  assets: {
    logoPath: string;
    logoSvgPath: string;
    ogImagePath: string;
    faviconPath: string;
    appleTouchIcon152: string;
    appleTouchIcon167: string;
    appleTouchIcon180: string;
    pwaIcon192: string;
    pwaIcon512: string;
  };
  colors: {
    primary: string;
    primaryDark: string;
    secondary: string;
    accent: string;
    ivory: string;
    surface: string;
    ink: string;
  };
}

export const FESTIVAL_CONFIG: FestivalBrandConfig = {
  tenantSlug: process.env.EXPO_PUBLIC_DEFAULT_TENANT_SLUG || "alif-2k26",
  defaultTenantId:
    process.env.EXPO_PUBLIC_DEFAULT_TENANT_ID ||
    "00000000-0000-4000-8000-000000000001",

  institution: {
    name: "Al Manhajul Hidaya Da'wa Campus",
    nameArabic: "جامعة المنهج الهداية الدعوية",
    shortName: "Al Manhajul Hidaya",
  },

  festival: {
    name: "Alif",
    edition: "2k26",
    fullTitle: "Alif 2k26",
    tagline: "Manhaj Art Fiesta",
    arabicGreeting: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    description:
      "Manhaj Art Fiesta — the annual arts and literary confluence of Al Manhajul Hidaya Da'wa Campus, celebrating eloquence, calligraphy, creative arts, and stage excellence.",
    startDateIso: "2026-12-20T09:00:00+05:30",
    endDateIso: "2026-12-21T21:00:00+05:30",
    datesConfirmed: false,
    stats: {
      days: 2,
      stages: 1,
      programs: 70,
      teams: 4,
    },
  },

  domain: typeof window !== "undefined" ? window.location.origin : "",

  contact: {
    address:
      "Al Manhajul Hidaya, Nediyiruppu, Malappuram DT, Kerala, India – 673638",
    phone: "+91 9895580156",
    email: "manhajulhidayacm@gmail.com",
    mapsUrl:
      "https://maps.google.com/?q=Al+Manhajul+Hidaya+Nediyiruppu+Malappuram+Kerala+673638",
    socials: {
      whatsapp: "https://wa.me/919895580156",
    },
  },

  assets: {
    logoPath: "/brand/logo.webp",
    logoSvgPath: "/brand/logo.svg",
    ogImagePath: "/brand/og-banner.png",
    faviconPath: "/brand/favicon.png",
    appleTouchIcon152: "/brand/apple-touch-icon-152.png",
    appleTouchIcon167: "/brand/apple-touch-icon-167.png",
    appleTouchIcon180: "/brand/apple-touch-icon-180.png",
    pwaIcon192: "/brand/icon-192.png",
    pwaIcon512: "/brand/icon-512.png",
  },

  colors: {
    primary: "#0038FF",
    primaryDark: "#0028BE",
    secondary: "#FFD100",
    accent: "#00A878",
    ivory: "#FFFDF7",
    surface: "#FFFFFF",
    ink: "#0F172A",
  },
};
