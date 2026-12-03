/**
 * Who runs LeadX, for the privacy policy and terms. Set these in the hosting
 * settings (they are public on those pages anyway):
 *   NEXT_PUBLIC_LEGAL_OWNER          e.g. "Jane Doe" or "Acme Labs Pvt Ltd"
 *   NEXT_PUBLIC_LEGAL_CONTACT_EMAIL  e.g. "privacy@yourdomain.com"
 *   NEXT_PUBLIC_LEGAL_LOCATION       e.g. "New Delhi, India"
 */
export const LEGAL = {
  owner: process.env.NEXT_PUBLIC_LEGAL_OWNER?.trim() || null,
  contactEmail: process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim() || null,
  location: process.env.NEXT_PUBLIC_LEGAL_LOCATION?.trim() || "India",
  effectiveDate: "3 December 2026",
} as const;
