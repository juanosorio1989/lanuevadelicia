import type { ReactNode } from "react";
import { preload } from "react-dom";
import { Eyebrow } from "@/components/ui/Eyebrow";

/**
 * Sky, title and lead of an interior page, with the hills along the bottom. The hills strip is
 * `max(88px, 15vw)` high (the drawing is 1600x240, anchored right so the tall palms show on phones); the padding
 * keeps text above its darker ridges, where green-900 does not contrast enough.
 * On phones the hills are often the largest paint and CSS would discover them late, so they are preloaded.
 */
export function PageHeader({ title, lead, eyebrow, titleId, children }: { title: string; lead?: string; eyebrow?: string; titleId?: string; children?: ReactNode }) {
  preload("/art/hills.svg", { as: "image", fetchPriority: "high" });
  return (
    <div className="relative bg-linear-to-b from-sky-top to-sky-bottom pb-[max(88px,11vw)]">
      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-6 md:px-8 md:pt-10">
        {eyebrow && <Eyebrow color="text-green-900">{eyebrow}</Eyebrow>}
        <h1 id={titleId} className="text-page">
          {title}
        </h1>
        {lead && <p className="mt-2 max-w-2xl text-lg text-charcoal-900">{lead}</p>}
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[max(88px,15vw)] bg-[url(/art/hills.svg)] bg-[length:auto_100%] bg-[position:right_bottom] bg-no-repeat"
      />
    </div>
  );
}
