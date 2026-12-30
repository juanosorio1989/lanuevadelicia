import type { Restaurant } from "@/types/content";

// Every fact here comes from spec 02 (business facts). Do not add facts without owner confirmation.
export const restaurant: Restaurant = {
  name: "La Nueva Delicia",
  address: {
    street: "93-16B 37th Ave",
    locality: "Jackson Heights",
    region: "NY",
    postalCode: "11372",
    country: "US",
    oneLine: "93-16B 37th Ave, Jackson Heights, NY 11372",
  },
  phone: { e164: "+17186723456", display: "(718) 672-3456" },
  email: "info@lanuevadelicia.com",
  hours: [
    { days: [1, 2, 3, 4], open: "09:00", close: "21:00" },
    { days: [5, 6, 7], open: "09:00", close: "22:00" },
  ],
  breakfastUntil: "13:00",
  happyHour: [
    { days: [1, 2, 3, 4, 5], from: "12:00", to: "19:00" },
    { days: [6, 7], from: "17:00", to: "20:00" },
  ],
  happyHourCocktailPrice: 8,
  deliveryRange: { freeMiles: 1, maxMiles: 1.5 },
  closedDates: [{ month: 1, day: 1 }],
  specialHours: [
    { date: "2026-12-31", hours: { open: "09:00", close: "17:00" }, happyHour: { from: "12:00", to: "16:00" } },
    { date: "2027-01-01", hours: null },
  ],
  pricing: { salesTaxPer100k: 8875, cardSurchargePer100k: 4000, toGoFeeCents: 50 },
  cateringLeadDays: 4,
  instagram: {
    handle: "@lanuevadeliciarestaurante",
    url: "https://www.instagram.com/lanuevadeliciarestaurante/",
  },
  googleMapsUrl: "https://maps.app.goo.gl/4CmW2ZLtRpvPJKb56",
  rating: { value: 4.4, count: 452, asOf: "2026-11-12", displayCount: "450+" },
  delivery: [
    {
      app: "ubereats",
      label: "Uber Eats",
      url: "https://www.ubereats.com/store/la-nueva-delicias/uPk0HRZTWfGVY-h8iVvtoA",
    },
    {
      app: "doordash",
      label: "DoorDash",
      url: "https://www.doordash.com/store/la-nueva-delicia-jackson-heights-704445/13145759",
    },
    {
      app: "grubhub",
      label: "Grubhub",
      url: "https://www.grubhub.com/restaurant/la-nueva-delicia-9316-37th-ave-suite-b-jackson-heights/3157876",
    },
  ],
  // Guarded: the catering Pages Function imports this file and has no `process`.
  siteUrl: (typeof process !== "undefined" && process.env.NEXT_PUBLIC_SITE_URL) || "https://lanuevadelicia.com",
  timeZone: "America/New_York",
  foundedClaim: { es: "más de 30 años", en: "30+ years" },
};
