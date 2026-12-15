import { describe, expect, it } from "vitest";
import {
  buildCateringEmail,
  cateringRequestSchema,
  earliestPickupDate,
  latestPickupDate,
  pickupDateError,
  type CateringRequest,
} from "@/lib/catering";

const NOW = new Date("2026-12-15T15:00:00Z");

const base: CateringRequest = {
  name: "Ana Pérez",
  phone: "718-555-0100",
  pickupDate: "2026-12-19",
  message: "Bandejas para 20 personas",
  locale: "es",
  website: "",
  turnstileToken: "tok",
};

describe("earliestPickupDate", () => {
  it("adds the lead days to the New York date", () => {
    expect(earliestPickupDate(NOW)).toBe("2026-12-19");
  });
  it("uses the New York calendar date, not UTC", () => {
    expect(earliestPickupDate(new Date("2026-12-16T03:00:00Z"))).toBe("2026-12-19");
  });
  it("accepts a custom lead time", () => {
    expect(earliestPickupDate(NOW, 0)).toBe("2026-12-15");
  });
});

describe("latestPickupDate", () => {
  it("is the New York date plus 365 days", () => {
    expect(latestPickupDate(NOW)).toBe("2027-12-15");
  });
  it("uses the New York calendar date, not UTC", () => {
    expect(latestPickupDate(new Date("2026-12-16T03:00:00Z"))).toBe("2027-12-15");
  });
});

describe("pickupDateError", () => {
  it.each([
    ["2026-12-18", "tooSoon"],
    ["2026-12-19", null],
    ["2027-01-01", "closed"],
    ["2027-12-16", "tooFar"],
    ["19/12/2026", "format"],
    ["2026-02-30", "format"],
  ])("%s -> %s", (date, expected) => {
    expect(pickupDateError(date, NOW)).toBe(expected);
  });
});

describe("cateringRequestSchema", () => {
  it("accepts a valid request and trims text", () => {
    const r = cateringRequestSchema.parse({ ...base, name: "  Ana  " });
    expect(r.name).toBe("Ana");
  });
  it("rejects a name with a newline", () => {
    expect(cateringRequestSchema.safeParse({ ...base, name: "Ana\nBcc: x@y.z" }).success).toBe(false);
  });
  it("rejects 51 lines", () => {
    const lines = Array.from({ length: 51 }, () => ({ itemId: "mini-bandeja-paisa", qty: 1 }));
    expect(cateringRequestSchema.safeParse({ ...base, lines }).success).toBe(false);
  });
  it("rejects people: 0", () => {
    expect(cateringRequestSchema.safeParse({ ...base, people: 0 }).success).toBe(false);
  });
  it("rejects an extra key", () => {
    expect(cateringRequestSchema.safeParse({ ...base, price: 1 }).success).toBe(false);
  });
  it("rejects an extra key inside a line", () => {
    const lines = [{ itemId: "mini-bandeja-paisa", qty: 1, unitCents: 1 }];
    expect(cateringRequestSchema.safeParse({ ...base, lines }).success).toBe(false);
  });
  it("requires the honeypot field", () => {
    const { website: _omit, ...rest } = base;
    void _omit;
    expect(cateringRequestSchema.safeParse(rest).success).toBe(false);
  });
});

describe("buildCateringEmail", () => {
  it("lists the quote lines, totals and the to-go note", () => {
    const { subject, text } = buildCateringEmail(
      { ...base, email: "ana@example.com", people: 20, pickupTime: "2 pm",
        lines: [{ itemId: "mini-bandeja-paisa", qty: 1 }] },
      NOW,
    );
    expect(subject).toBe("Catering: Ana Pérez, 2026-12-19");
    for (const s of ["Mini Bandeja Paisa", "$17.00", "$1.51", "$18.51", "$19.26", "ana@example.com", "2 pm", "20",
      "718-555-0100", "Bandejas para 20 personas", "Español"]) {
      expect(text).toContain(s);
    }
    expect(text).toContain("Los pedidos para llevar tienen un adicional de $0.50 por producto.");
  });
  it("has no quote section without lines", () => {
    const { text } = buildCateringEmail({ ...base, locale: "en" }, NOW);
    expect(text).not.toMatch(/Cotización/);
    expect(text).not.toContain("$");
    expect(text).toContain("Inglés");
  });
  it("has no quote section when no line resolves", () => {
    const { text } = buildCateringEmail({ ...base, lines: [{ itemId: "nope", qty: 1 }] }, NOW);
    expect(text).not.toMatch(/Cotización/);
  });
});
