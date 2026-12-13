import type { SiteDocument } from "@/lib/siteEditor/types";

/**
 * Returns a clean empty SiteDocument placeholder.
 * The editor now loads and edits the standalone HTML pages in `public/*.html`
 * rather than seeding the legacy built-in home template.
 */
export function buildDefaultHomeDocument(): SiteDocument {
  return {
    schema: 1,
    sections: [],
  };
}
