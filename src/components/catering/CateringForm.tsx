"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { restaurant } from "@/data/restaurant";
import type { Locale } from "@/i18n/routing";
import { track } from "@/lib/analytics";
import type { CateringRequest } from "@/lib/catering";
import { earliestPickupDate, latestPickupDate } from "@/lib/pickup-date";
import { telHref } from "@/lib/links";
import { computeQuote, formatCents, formatPercent, normalizeLines } from "@/lib/quote";
import { useQuoteLines } from "@/lib/quote-store";

export type CateringFormStrings = {
  name: string;
  phone: string;
  email: string;
  date: string;
  time: string;
  people: string;
  message: string;
  attach: string;
  send: string;
  sending: string;
  success: string;
  /** Template with {phone}. */
  error: string;
  /** Template with {days}. */
  dateError: string;
  // Quote summary, reused from the quote panel.
  subtotal: string;
  /** Template with {rate}. */
  tax: string;
  cash: string;
  /** Template with {rate}. */
  card: string;
  /** Template with {fee}. */
  toGo: string;
  attachTooMany: string;
};

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId?: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const MAX_QUOTE_LINES = 50;
const DATE_ERRORS = new Set(["tooSoon", "closed"]);

let scriptPromise: Promise<Turnstile> | null = null;
function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<Turnstile>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

const subscribeNever = () => () => {};
/** False on the server and during hydration, true afterwards: no setState in an effect, no hydration mismatch. */
const useMounted = () => useSyncExternalStore(subscribeNever, () => true, () => false);

const field = "mt-1 block w-full rounded-control border-2 border-green-900 bg-white aria-invalid:border-terra-700 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900";
const row = "flex items-baseline justify-between gap-3";

export function CateringForm({ siteKey, locale, strings: t }: { siteKey: string; locale: Locale; strings: CateringFormStrings }) {
  const mounted = useMounted();
  const [attach, setAttach] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  // Widget errors are tracked apart from submit errors: a new token clears only the widget one, because the reset
  // after a failed submit also issues a token and must not hide that submit's phone fallback.
  const [widgetFailed, setWidgetFailed] = useState(false);
  const [dateFailed, setDateFailed] = useState(false);
  const submitting = useRef(false);
  const widgetId = useRef<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const success = useRef<HTMLParagraphElement>(null);
  const lines = useQuoteLines();
  const merged = useMemo(() => normalizeLines(lines), [lines]);
  const quote = useMemo(() => computeQuote(merged), [merged]);
  const tooMany = merged.length > MAX_QUOTE_LINES;
  const pricing = restaurant.pricing;
  const hasQuote = quote.lines.length > 0;
  // Computed on the client only: the form renders after mount, so server and client never disagree.
  const minDate = useMemo(() => (mounted ? earliestPickupDate(new Date()) : ""), [mounted]);
  const maxDate = useMemo(() => (mounted ? latestPickupDate(new Date()) : ""), [mounted]);

  // The Turnstile container exists only after mount, so the widget is rendered once that flag flips.
  useEffect(() => {
    if (!mounted || done) return;
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !container.current) return;
        widgetId.current = ts.render(container.current, {
          sitekey: siteKey,
          language: locale,
          callback: (value: string) => {
            setToken(value);
            setWidgetFailed(false);
          },
          "expired-callback": () => setToken(null),
          "error-callback": () => {
            setToken(null);
            setWidgetFailed(true);
          },
        });
      })
      .catch(() => {
        // Without the widget the button stays disabled; show the phone so the visitor can still reach us.
        if (!cancelled) setWidgetFailed(true);
      });
    return () => {
      cancelled = true;
      widgetId.current = null;
    };
  }, [mounted, done, siteKey, locale]);

  // The message takes the form's place at its top, while the screen is still down at the button: bring it to the middle.
  useEffect(() => {
    if (!done) return;
    success.current?.focus({ preventScroll: true });
    success.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [done]);

  if (!mounted) return null;

  const [errBefore, errAfter = ""] = t.error.split("{phone}");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current || !token) return;
    submitting.current = true;
    setSending(true);
    setFailed(false);
    setDateFailed(false);
    const data = new FormData(e.currentTarget);
    const str = (k: string) => String(data.get(k) ?? "").trim();
    const withQuote = attach && hasQuote && !tooMany;
    const body: CateringRequest = {
      name: str("name"),
      phone: str("phone"),
      pickupDate: str("pickupDate"),
      message: str("message"),
      locale,
      website: String(data.get("website") ?? ""),
      turnstileToken: token,
    };
    if (str("email")) body.email = str("email");
    if (str("pickupTime")) body.pickupTime = str("pickupTime");
    if (str("people")) body.people = Number(str("people"));
    if (withQuote) body.lines = merged;
    let ok = false;
    let code = "";
    try {
      const res = await fetch("/api/catering", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      ok = res.ok;
      if (!ok) code = ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "";
    } catch {
      ok = false;
    }
    track("submit_catering", { result: ok ? "ok" : "error", with_quote: withQuote ? "yes" : "no" });
    if (ok) {
      setDone(true);
    } else {
      if (DATE_ERRORS.has(code)) setDateFailed(true);
      else setFailed(true);
      // A Turnstile token is single use.
      setToken(null);
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
    }
    submitting.current = false;
    setSending(false);
  }

  if (done) {
    return (
      <p ref={success} tabIndex={-1} role="status" className="mt-8 border-l-8 border-leaf-700 bg-sand-100 p-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900">
        {t.success}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <label className="block font-bold">
        {t.name}
        <input name="name" required maxLength={100} autoComplete="name" className={field} />
      </label>
      <label className="block font-bold">
        {t.phone}
        <input name="phone" type="tel" required minLength={7} maxLength={30} autoComplete="tel" className={field} />
      </label>
      <label className="block font-bold">
        {t.email}
        <input name="email" type="email" maxLength={200} autoComplete="email" className={field} />
      </label>
      <div>
        <label className="block font-bold">
          {t.date}
          <input
            name="pickupDate"
            type="date"
            required
            min={minDate}
            max={maxDate}
            aria-invalid={dateFailed || undefined}
            aria-describedby={dateFailed ? "catering-date-error" : undefined}
            className={field}
          />
        </label>
        {dateFailed && (
          <p id="catering-date-error" role="alert" className="mt-1 font-bold text-terra-700">
            {t.dateError.replace("{days}", String(restaurant.cateringLeadDays))}
          </p>
        )}
      </div>
      <label className="block font-bold">
        {t.time}
        <input name="pickupTime" maxLength={30} className={field} />
      </label>
      <label className="block font-bold">
        {t.people}
        <input name="people" type="number" inputMode="numeric" min={1} max={1000} step={1} className={field} />
      </label>
      <label className="block font-bold">
        {t.message}
        <textarea name="message" required maxLength={2000} rows={5} className={field} />
      </label>

      {hasQuote && (
        <div className="border-2 border-sand-100 bg-white p-4">
          <label className="flex min-h-11 items-center gap-3 font-bold">
            <input
              type="checkbox"
              checked={attach && !tooMany}
              disabled={tooMany}
              onChange={(e) => setAttach(e.target.checked)}
              className="size-5 accent-green-900"
            />
            {t.attach}
          </label>
          {tooMany && <p className="text-sm text-muted-600">{t.attachTooMany}</p>}
          <div className="mt-2 text-sm">
            <ul className="divide-y divide-sand-100">
              {quote.lines.map((l, i) => {
                const detail = [l.variantLabel?.[locale], l.flavorLabel?.[locale]].filter(Boolean).join(", ");
                return (
                  <li key={`${l.key}#${i}`} className={`${row} py-1`}>
                    <span>
                      {l.qty} × {l.item.name[locale]}
                      {detail && ` (${detail})`}
                    </span>
                    <span className="shrink-0">{formatCents(l.totalCents)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-sand-100 pt-2">
              <div className={row}>
                <dt>{t.subtotal}</dt>
                <dd>{formatCents(quote.subtotalCents)}</dd>
              </div>
              <div className={row}>
                <dt>{t.tax.replace("{rate}", formatPercent(pricing.salesTaxPer100k))}</dt>
                <dd>{formatCents(quote.taxCents)}</dd>
              </div>
              <div className={`${row} font-bold`}>
                <dt>{t.cash}</dt>
                <dd>{formatCents(quote.cashTotalCents)}</dd>
              </div>
              <div className={`${row} font-bold`}>
                <dt>{t.card.replace("{rate}", formatPercent(pricing.cardSurchargePer100k))}</dt>
                <dd>{formatCents(quote.cardTotalCents)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-muted-600">{t.toGo.replace("{fee}", formatCents(pricing.toGoFeeCents))}</p>
          </div>
        </div>
      )}

      {/* Honeypot: bots fill it, people never see it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div ref={container} className="min-h-[65px]" />

      {(failed || widgetFailed) && (
        <p role="alert" className="font-bold text-terra-700">
          {errBefore}
          <a href={telHref()} className="underline">
            {restaurant.phone.display}
          </a>
          {errAfter}
        </p>
      )}

      <button
        type="submit"
        disabled={!token || sending}
        className="inline-flex min-h-11 items-center justify-center rounded-control bg-terra-700 px-6 py-2 font-bold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900"
      >
        {sending ? t.sending : t.send}
      </button>
    </form>
  );
}
