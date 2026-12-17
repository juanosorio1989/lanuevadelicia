// The catering inquiry endpoint as a pure function (spec 2026-12-15-quote-cart-design/catering-form.md), so Vitest
// can run it with a fake fetch. functions/api/catering.ts wires it to Cloudflare Pages. Never log request bodies,
// tokens or env values.
import { restaurant } from "@/data/restaurant";
import { buildCateringEmail, cateringRequestSchema, pickupDateError } from "./catering";

export type CateringEnv = { RESEND_API_KEY: string; TURNSTILE_SECRET_KEY: string };
type Deps = { fetch: typeof fetch; now: () => Date };

const MAX_BODY_BYTES = 32 * 1024;
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_URL = "https://api.resend.com/emails";
const FROM = "Sitio web La Nueva Delicia <web@lanuevadelicia.com>";

const json = (status: number, body: { ok: true } | { ok: false; error: string }) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const fail = (status: number, error: string) => json(status, { ok: false, error });

/** Reads the body as text, or null when it is larger than the limit. Stops reading at the limit. */
async function readCapped(req: Request, limit: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

async function turnstileOk(token: string, ip: string | null, env: CateringEnv, f: typeof fetch): Promise<boolean> {
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET_KEY);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const res = await f(SITEVERIFY_URL, { method: "POST", body: form });
    const data = (await res.json()) as { success?: unknown; "error-codes"?: unknown };
    if (data.success === true) return true;
    const codes = data["error-codes"];
    console.warn(`catering: siteverify rejected (${Array.isArray(codes) ? codes.join(",") : "?"})`);
    return false;
  } catch (e) {
    console.error(`catering: siteverify unreachable (${e instanceof Error ? e.name + ": " + e.message : "unknown"})`);
    return false;
  }
}

export async function handleCatering(req: Request, env: CateringEnv, deps: Deps): Promise<Response> {
  if (req.method !== "POST") return fail(405, "method");
  // Second guard: functions/api/catering.ts already wraps fetch; calling it unbound here (Workers' global fetch
  // throws "Illegal invocation" when called as deps.fetch(...)) keeps the handler safe for any caller.
  const f = deps.fetch;

  // 1. Size, JSON, schema.
  const raw = await readCapped(req, MAX_BODY_BYTES);
  if (raw === null) return fail(400, "invalid");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "invalid");
  }
  const parsed = cateringRequestSchema.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const data = parsed.data;

  // 2. Honeypot: accept silently, do nothing.
  if (data.website !== "") return json(200, { ok: true });

  // 3. Pickup date.
  const now = deps.now();
  const dateError = pickupDateError(data.pickupDate, now);
  if (dateError) return fail(400, dateError);

  // 4. Turnstile.
  if (!(await turnstileOk(data.turnstileToken, req.headers.get("CF-Connecting-IP"), env, f))) {
    return fail(403, "turnstile");
  }

  // 5. Email through Resend. Prices come only from the menu data (buildCateringEmail recomputes the quote).
  const { subject, text } = buildCateringEmail(data, now);
  const payload = {
    from: FROM,
    to: [restaurant.email],
    ...(data.email && { reply_to: data.email }),
    subject,
    text,
  };
  try {
    const res = await f(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error(`catering: Resend responded ${res.status}`);
      return fail(502, "send");
    }
  } catch (e) {
    // Error class and message only: never the request body or headers.
    console.error(`catering: Resend unreachable (${e instanceof Error ? e.name + ": " + e.message : "unknown"})`);
    return fail(502, "send");
  }
  return json(200, { ok: true });
}
