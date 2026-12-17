// Cloudflare Pages Function: POST /api/catering (spec 2026-12-15-quote-cart-design/catering-form.md).
// Secrets RESEND_API_KEY and TURNSTILE_SECRET_KEY live only in the Cloudflare Pages settings.
import { handleCatering, type CateringEnv } from "@/lib/catering-handler";

// Wrap the global fetch so it is never called with a foreign `this` (Workers throws "Illegal invocation").
export const onRequestPost: PagesFunction<CateringEnv> = (ctx) =>
  handleCatering(ctx.request, ctx.env, { fetch: (input, init) => fetch(input, init), now: () => new Date() });

// Any other method: 405 (the method-specific handler above takes precedence for POST).
export const onRequest: PagesFunction<CateringEnv> = () =>
  new Response(JSON.stringify({ ok: false, error: "method" }), {
    status: 405,
    headers: { "content-type": "application/json; charset=utf-8", allow: "POST" },
  });
