import type { ReactNode } from "react";

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`font-display text-[1.05rem] font-semibold text-terra-700 ${className}`.trim()}>
      {children}
    </p>
  );
}
