"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { Locale } from "@/i18n/routing";
import { liveTarget } from "@/lib/quote-control";
import { QUOTE_OPEN_EVENT } from "@/lib/quote-ui";
import type { QuotePanelProps, QuotePanelStrings } from "./QuotePanel";

export type { QuotePanelStrings };

/**
 * Mounted once in the locale layout. Listens for QUOTE_OPEN_EVENT and imports QuotePanel (which pulls in the menu)
 * on the first open, so the menu data stays out of the initial bundle. Focus returns to the opener on close.
 */
export function QuotePanelHost({ strings, locale }: { strings: QuotePanelStrings; locale: Locale }) {
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [Panel, setPanel] = useState<ComponentType<QuotePanelProps> | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = root.current;
    const onOpen = () => {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
      import("./QuotePanel")
        .then((m) => setPanel(() => m.QuotePanel))
        // A stale chunk after a deploy: a reload fetches the new build.
        .catch(() => window.location.reload());
    };
    window.addEventListener(QUOTE_OPEN_EVENT, onOpen);
    el?.setAttribute("data-ready", "");
    return () => {
      window.removeEventListener(QUOTE_OPEN_EVENT, onOpen);
      el?.removeAttribute("data-ready");
    };
  }, []);

  return (
    <div ref={root} data-quote-panel-host="">
      {Panel && (
        <Panel
          open={open}
          strings={strings}
          locale={locale}
          onClosed={() => {
            setOpen(false);
            liveTarget(opener.current)?.focus();
          }}
        />
      )}
    </div>
  );
}
