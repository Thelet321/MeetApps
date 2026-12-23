/**
 * Business details shown on the legal pages (terms / privacy / accessibility).
 * Optional fields are simply left out of the pages when empty — fill them in
 * here (e.g. the עוסק מורשה/פטור number and address) and they appear
 * everywhere automatically.
 */
export const BUSINESS = {
  /** Operator of the business, as shown in the terms/privacy pages. */
  ownerName: "תכלת אורנשטיין",
  /** Public brand name of the site. */
  siteName: "MeetApps",
  phone: "0542325818",
  email: "thelet.oren@gmail.com",
  /** עוסק פטור / מורשה / ח.פ. — leave empty until filled in. */
  businessId: "",
  /** Street address / city — leave empty until filled in. */
  address: "",
} as const;

export const LEGAL_LAST_UPDATED = "23.12.2026";
