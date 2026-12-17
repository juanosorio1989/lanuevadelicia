// Quote cart store: localStorage-backed, observable, SSR-safe. Loaded on every page by small client islands, so it
// imports only the menu-free quote-line module (never @/data/menu).
import { useSyncExternalStore } from "react";
import { lineKey, type QuoteLine } from "./quote-line";

export const QUOTE_STORAGE_KEY = "lnd-quote-v1";
const MAX_QTY = 99;
const EMPTY: QuoteLine[] = [];

/** Shape check only (no menu lookup): drops malformed entries; bad JSON or another version gives []. */
export function parseStored(raw: string | null): QuoteLine[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as { version?: unknown; lines?: unknown };
    if (!data || data.version !== 1 || !Array.isArray(data.lines)) return [];
    const out: QuoteLine[] = [];
    for (const e of data.lines as Record<string, unknown>[]) {
      if (!e || typeof e !== "object") continue;
      if (typeof e.itemId !== "string") continue;
      if (typeof e.qty !== "number" || !Number.isInteger(e.qty) || e.qty < 1 || e.qty > MAX_QTY) continue;
      const line: QuoteLine = { itemId: e.itemId, qty: e.qty };
      if (typeof e.variant === "string") line.variant = e.variant;
      if (typeof e.flavor === "string") line.flavor = e.flavor;
      out.push(line);
    }
    return out;
  } catch {
    return [];
  }
}

let cache: QuoteLine[] | null = null;
const listeners = new Set<() => void>();
let listening = false;

function readStorage(): QuoteLine[] {
  try {
    return parseStored(localStorage.getItem(QUOTE_STORAGE_KEY));
  } catch {
    return [];
  }
}

function notify() {
  listeners.forEach((cb) => cb());
}

function commit(lines: QuoteLine[]) {
  cache = lines;
  try {
    localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify({ version: 1, lines }));
  } catch {
    // private mode or quota: keep the in-memory state
  }
  notify();
}

export function getLines(): QuoteLine[] {
  if (cache === null) cache = readStorage();
  return cache;
}

function onStorage(e: Event) {
  const key = (e as StorageEvent).key;
  if (key !== null && key !== undefined && key !== QUOTE_STORAGE_KEY) return;
  cache = readStorage();
  notify();
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (!listening && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    listening = true;
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && listening && typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
      listening = false;
    }
  };
}

function clampQty(n: number): number {
  return Number.isFinite(n) ? Math.min(MAX_QTY, Math.trunc(n)) : 0;
}

export function addLine(l: Omit<QuoteLine, "qty">, qty = 1): void {
  const add = clampQty(qty);
  if (add <= 0) return;
  const key = lineKey(l);
  const lines = getLines();
  const i = lines.findIndex((x) => lineKey(x) === key);
  if (i >= 0) {
    const next = lines.slice();
    next[i] = { ...next[i], qty: Math.min(MAX_QTY, next[i].qty + add) };
    commit(next);
  } else {
    commit([...lines, { ...l, qty: add }]);
  }
}

export function setQty(key: string, qty: number): void {
  const lines = getLines();
  const q = clampQty(qty);
  if (q <= 0) {
    commit(lines.filter((x) => lineKey(x) !== key));
    return;
  }
  commit(lines.map((x) => (lineKey(x) === key ? { ...x, qty: q } : x)));
}

export function replaceLines(lines: QuoteLine[]): void {
  commit(lines);
}

export function clearLines(): void {
  commit([]);
}

export function useQuoteLines(): QuoteLine[] {
  return useSyncExternalStore(subscribe, getLines, () => EMPTY);
}

export function useQuoteCount(): number {
  const lines = useQuoteLines();
  return lines.reduce((n, l) => n + l.qty, 0);
}
