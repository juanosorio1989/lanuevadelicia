import type { ReactNode } from "react";

/** `color` replaces the default text color class (on a dark or mango band); adding a second one would leave the winner to stylesheet order. */
export function Eyebrow({ children, className = "", color = "text-terra-700" }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <p className={`font-display text-[1.05rem] font-semibold ${color} ${className}`.trim()}>
      {children}
    </p>
  );
}
