import { describe, expect, it, vi } from "vitest";
import { handleCatering } from "@/lib/catering-handler";

const env = { RESEND_API_KEY: "re_test", TURNSTILE_SECRET_KEY: "ts_test" };
const now = () => new Date("2026-12-15T15:00:00Z");
const URL_ = "https://lanuevadelicia.com/api/catering";

const valid = {
  name: "Ana",
  phone: "718-555-0100",
  pickupDate: "2026-12-19",
  message: "Hola",
  locale: "es",
  website: "",
  turnstileToken: "tok",
};

type Call = { url: string; init?: RequestInit };

function fakeFetch(opts: { turnstile?: unknown; resendStatus?: number; throwOn?: "turnstile" | "resend" } = {}) {
  const calls: Call[] = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes("siteverify")) {
      if (opts.throwOn === "turnstile") throw new Error("down");
      return new Response(JSON.stringify(opts.turnstile ?? { success: true }));
    }
    if (opts.throwOn === "resend") throw new Error("down");
    return new Response("{}", { status: opts.resendStatus ?? 200 });
  }) as typeof fetch;
  return { fn, calls };
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request(URL_, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function run(body: unknown, f = fakeFetch(), headers: Record<string, string> = {}) {
  const res = await handleCatering(post(body, headers), env, { fetch: f.fn, now });
  return { res, json: await res.json(), calls: f.calls };
}

describe("handleCatering", () => {
  it("verifies Turnstile then sends one email", async () => {
    const f = fakeFetch();
    const { res, json, calls } = await run(valid, f, { "CF-Connecting-IP": "203.0.113.9" });
    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const form = calls[0].init?.body as URLSearchParams | FormData;
    expect(form.get("secret")).toBe("ts_test");
    expect(form.get("response")).toBe("tok");
    expect(form.get("remoteip")).toBe("203.0.113.9");
    expect(calls[1].url).toBe("https://api.resend.com/emails");
    expect(new Headers(calls[1].init?.headers).get("authorization")).toBe("Bearer re_test");
    const sent = JSON.parse(String(calls[1].init?.body));
    expect(sent.to).toEqual(["info@lanuevadelicia.com"]);
    expect(sent.from).toBe("Sitio web La Nueva Delicia <web@lanuevadelicia.com>");
    expect(sent.subject).toBe("Catering: Ana, 2026-12-19");
    expect(sent).not.toHaveProperty("reply_to");
  });

  it("logs siteverify rejection codes without secrets", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const f = fakeFetch({ turnstile: { success: false, "error-codes": ["invalid-input-secret"] } });
      const { res } = await run(valid, f, { "CF-Connecting-IP": "203.0.113.9" });
      expect(res.status).toBe(403);
      const logged = [...warn.mock.calls, ...err.mock.calls].map((c) => c.map(String).join(" "));
      expect(logged.some((l) => l.includes("invalid-input-secret"))).toBe(true);
      for (const l of logged) {
        expect(l).not.toContain("ts_test");
        expect(l).not.toContain("tok");
        expect(l).not.toContain("203.0.113.9");
      }
    } finally {
      warn.mockRestore();
      err.mockRestore();
    }
  });

  it("logs siteverify unreachable", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { res } = await run(valid, fakeFetch({ throwOn: "turnstile" }));
      expect(res.status).toBe(403);
      const logged = err.mock.calls.map((c) => c.map(String).join(" "));
      expect(logged.some((l) => l.includes("siteverify unreachable"))).toBe(true);
      for (const l of logged) {
        expect(l).not.toContain("ts_test");
        expect(l).not.toContain("tok");
      }
    } finally {
      err.mockRestore();
    }
  });

  it("sets reply_to when the visitor gives an email", async () => {
    const { calls } = await run({ ...valid, email: "ana@example.com" });
    expect(JSON.parse(String(calls[1].init?.body)).reply_to).toBe("ana@example.com");
  });

  it("ignores tampered prices: lines with price fields are rejected", async () => {
    const { res, calls } = await run({ ...valid, lines: [{ itemId: "mini-bandeja-paisa", qty: 1, totalCents: 1 }] });
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("emails menu prices for attached lines", async () => {
    const { calls } = await run({ ...valid, lines: [{ itemId: "mini-bandeja-paisa", qty: 1 }] });
    expect(JSON.parse(String(calls[1].init?.body)).text).toContain("$19.26");
  });

  it("drops a filled honeypot silently", async () => {
    const { res, json, calls } = await run({ ...valid, website: "spam" });
    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(calls).toHaveLength(0);
  });

  it("rejects a missing name", async () => {
    const { name: _n, ...rest } = valid;
    void _n;
    const { res, json, calls } = await run(rest);
    expect(res.status).toBe(400);
    expect(json).toEqual({ ok: false, error: "invalid" });
    expect(calls).toHaveLength(0);
  });

  it("rejects a date too soon", async () => {
    const { res, json, calls } = await run({ ...valid, pickupDate: "2026-12-18" });
    expect(res.status).toBe(400);
    expect(json).toEqual({ ok: false, error: "tooSoon" });
    expect(calls).toHaveLength(0);
  });

  it("returns 403 when Turnstile fails, without sending", async () => {
    const f = fakeFetch({ turnstile: { success: false } });
    const { res, json, calls } = await run(valid, f);
    expect(res.status).toBe(403);
    expect(json).toEqual({ ok: false, error: "turnstile" });
    expect(calls).toHaveLength(1);
  });

  it("returns 403 when Turnstile is unreachable", async () => {
    const { res, calls } = await run(valid, fakeFetch({ throwOn: "turnstile" }));
    expect(res.status).toBe(403);
    expect(calls).toHaveLength(1);
  });

  it("returns 502 when Resend fails", async () => {
    const { res, json } = await run(valid, fakeFetch({ resendStatus: 500 }));
    expect(res.status).toBe(502);
    expect(json).toEqual({ ok: false, error: "send" });
  });

  it("returns 502 when Resend is unreachable", async () => {
    const { res } = await run(valid, fakeFetch({ throwOn: "resend" }));
    expect(res.status).toBe(502);
  });

  it("calls fetch unbound, as Workers requires", async () => {
    // Workers' global fetch throws "Illegal invocation" when called as a method of another object.
    const inner = fakeFetch();
    const strict = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
      return inner.fn(input, init);
    } as typeof fetch;
    const { res, json, calls } = await run(valid, { fn: strict, calls: inner.calls });
    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(calls).toHaveLength(2);
  });

  it("rejects a non-JSON body", async () => {
    const { res, json, calls } = await run("not json");
    expect(res.status).toBe(400);
    expect(json).toEqual({ ok: false, error: "invalid" });
    expect(calls).toHaveLength(0);
  });

  it("rejects a body over 32 KB", async () => {
    const { res, calls } = await run({ ...valid, message: "x".repeat(33 * 1024) });
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });
});
