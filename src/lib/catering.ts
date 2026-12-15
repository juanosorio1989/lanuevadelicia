// Catering inquiry: request schema, pickup date rules and the email to the restaurant
// (spec 2026-12-15-quote-cart-design/catering-form.md). Pure module: no DOM, React or Next imports, because the
// catering Pages Function (functions/api/catering.ts) bundles it. Prices are always recomputed from the menu data;
// the schema has no price fields and rejects unknown keys.
import { z } from "zod";
import { restaurant } from "@/data/restaurant";
import { computeQuote, formatCents, formatPercent, type QuoteLine } from "./quote";

export type CateringRequest = {
  name: string;
  phone: string;
  email?: string;
  pickupDate: string;
  pickupTime?: string;
  people?: number;
  message: string;
  locale: "es" | "en";
  lines?: QuoteLine[];
  website: string;
  turnstileToken: string;
};

export type PickupDateError = "format" | "tooSoon" | "closed" | "tooFar";

const MAX_LINES = 50;
const MAX_DAYS_AHEAD = 365;

/** One line of text: no CR or LF, so it can never inject an email header. */
const oneLine = /^[^\r\n]*$/;
const lineText = (min: number, max: number) => z.string().trim().min(min).max(max).regex(oneLine);

const quoteLineSchema = z.strictObject({
  itemId: lineText(1, 100),
  variant: lineText(1, 200).optional(),
  flavor: lineText(1, 200).optional(),
  qty: z.number().int().min(1).max(99),
});

export const cateringRequestSchema: z.ZodType<CateringRequest> = z.strictObject({
  name: lineText(1, 100),
  phone: lineText(7, 30),
  email: z.string().trim().max(200).pipe(z.email()).optional(),
  // Only shape-limited here; pickupDateError reports the exact problem ("format" included).
  pickupDate: z.string().max(10).regex(oneLine),
  pickupTime: lineText(0, 30).optional(),
  people: z.number().int().min(1).max(1000).optional(),
  message: z.string().trim().min(1).max(2000),
  locale: z.enum(["es", "en"]),
  lines: z.array(quoteLineSchema).max(MAX_LINES).optional(),
  website: z.string(),
  turnstileToken: z.string().min(1).max(2048),
});

/** Today's calendar date in the restaurant's time zone, as UTC midnight of that date. */
function restaurantToday(now: Date): Date {
  // en-CA formats as YYYY-MM-DD.
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurant.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${ymd}T00:00:00Z`);
}

const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * 86_400_000);

/** The first date a catering order can be picked up: today in New York plus the lead days, "YYYY-MM-DD". */
export function earliestPickupDate(now: Date, leadDays: number = restaurant.cateringLeadDays): string {
  return isoDate(addDays(restaurantToday(now), leadDays));
}

/** Null when the date is a valid pickup date; otherwise why not. */
export function pickupDateError(date: string, now: Date): PickupDateError | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "format";
  const d = new Date(`${date}T00:00:00Z`);
  // Rejects impossible dates such as 2026-02-30, which Date would roll over.
  if (Number.isNaN(d.getTime()) || isoDate(d) !== date) return "format";
  if (date < earliestPickupDate(now)) return "tooSoon";
  if (date > isoDate(addDays(restaurantToday(now), MAX_DAYS_AHEAD))) return "tooFar";
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  if (restaurant.closedDates.some((c) => c.month === month && c.day === day)) return "closed";
  return null;
}

const LANGUAGE = { es: "Español", en: "Inglés" } as const;

/** The email to the restaurant. Always Spanish (staff language), with the visitor's language noted. */
export function buildCateringEmail(req: CateringRequest, now: Date): { subject: string; text: string } {
  void now; // Reserved for a "sent at" line; kept in the signature so callers pass the same clock as the handler.
  const out: string[] = [
    "Nueva consulta de catering o pedido grande desde el sitio web.",
    "",
    `Nombre: ${req.name}`,
    `Teléfono: ${req.phone}`,
    `Correo: ${req.email ?? "(no lo dio)"}`,
    `Fecha de recogida: ${req.pickupDate}`,
    `Hora de recogida: ${req.pickupTime || "(no la dio)"}`,
    `Personas (aprox.): ${req.people ?? "(no lo dio)"}`,
    `Idioma del visitante: ${LANGUAGE[req.locale]}`,
    "",
    "Mensaje:",
    req.message,
  ];

  const quote = computeQuote(req.lines ?? []);
  if (quote.lines.length > 0) {
    const { salesTaxPer100k, cardSurchargePer100k, toGoFeeCents } = restaurant.pricing;
    out.push("", "Cotización adjunta (precios del menú, recalculados en el servidor):");
    for (const l of quote.lines) {
      const choices = [l.variantLabel?.es, l.flavorLabel?.es].filter(Boolean).join(", ");
      const name = choices ? `${l.item.name.es} (${choices})` : l.item.name.es;
      out.push(`- ${name}: ${l.qty} × ${formatCents(l.unitCents)} = ${formatCents(l.totalCents)}`);
    }
    out.push(
      "",
      `Subtotal: ${formatCents(quote.subtotalCents)}`,
      `Impuesto NY ${formatPercent(salesTaxPer100k)}: ${formatCents(quote.taxCents)}`,
      `Total en efectivo o Zelle: ${formatCents(quote.cashTotalCents)}`,
      `Total con tarjeta (crédito o débito, +${formatPercent(cardSurchargePer100k)}): ${formatCents(quote.cardTotalCents)}`,
      `Los pedidos para llevar tienen un adicional de ${formatCents(toGoFeeCents)} por producto.`,
    );
  }

  return { subject: `Catering: ${req.name}, ${req.pickupDate}`, text: out.join("\n") + "\n" };
}
