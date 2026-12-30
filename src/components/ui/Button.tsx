import type { AnchorHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "outline" | "on-dark" | "accent" | "light";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-6 py-2 text-base font-bold transition motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-terra-700 text-white hover:bg-green-900",
  outline: "border-2 border-green-900 text-green-900 hover:bg-green-900 hover:text-cream-50",
  "on-dark": "border-2 border-cream-50 text-cream-50 hover:bg-cream-50 hover:text-green-900",
  accent: "bg-mango-400 text-charcoal-900",
  light: "bg-white text-green-900",
};

const rings: Record<ButtonVariant, string> = {
  primary: "focus-visible:outline-green-900",
  outline: "focus-visible:outline-green-900",
  "on-dark": "focus-visible:outline-cream-50",
  accent: "focus-visible:outline-charcoal-900",
  light: "focus-visible:outline-green-900",
};

// A focus outline color class, not an offset, width or style one.
const ringColor = /focus-visible:outline-(?!offset-|\d|solid|dashed|dotted|double|none|hidden)/;

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className"> & {
  variant?: ButtonVariant;
  href: string;
  external?: boolean;
  className?: string;
  children: ReactNode;
};

// Button is server-safe: onClick (e.g. track()) requires rendering it from a client component (Task 7 adds TrackedLink).
export function Button({ variant = "primary", href, external, className = "", children, ...rest }: Props) {
  // A ring color in className (cream-50 on dark backgrounds) replaces the variant's: with both, stylesheet order decides.
  const ring = ringColor.test(className) ? "" : rings[variant];
  return (
    <a
      href={href}
      className={[base, variants[variant], ring, className].filter(Boolean).join(" ")}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
