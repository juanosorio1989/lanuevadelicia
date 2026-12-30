import type { ReactNode } from "react";
import { preload } from "react-dom";
import { Eyebrow } from "@/components/ui/Eyebrow";

/**
 * Sky, title and lead of an interior page, with a drawing along the bottom.
 * - "hills" (default): a strip `max(88px, 15vw)` high (the drawing is 1600x240, anchored right so the tall palms show
 *   on phones); the padding keeps text above its darker ridges, where green-900 does not contrast enough.
 * - "town": the home landscape (1600x700, at least 1000px wide), as in the home hero. The padding keeps the text above
 *   the Nevado's snow and leaves room for the sun on wide screens.
 * The drawing is often the largest paint and CSS would discover it late, so it is preloaded. The 404 passes
 * `preloadArt={false}`: the root not-found is part of every page's tree, so its preload would reach all of them.
 */
export function PageHeader({ title, lead, eyebrow, titleId, art = "hills", preloadArt = true, children }: { title: string; lead?: string; eyebrow?: string; titleId?: string; art?: "hills" | "town"; preloadArt?: boolean; children?: ReactNode }) {
  const town = art === "town";
  if (preloadArt) preload(town ? "/art/town.svg" : "/art/hills.svg", { as: "image", fetchPriority: "high" });
  return (
    <div
      className={
        town
          ? "relative isolate overflow-clip bg-linear-to-b from-sky-top to-sky-bottom to-66% pb-[max(19.375rem,34vw)]"
          : "relative bg-linear-to-b from-sky-top to-sky-bottom pb-[max(88px,11vw)]"
      }
    >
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
        className={
          town
            ? "absolute inset-0 -z-10 bg-[url(/art/town.svg)] bg-[length:max(100%,1000px)_auto] bg-[position:center_bottom_-1px] bg-no-repeat"
            : "pointer-events-none absolute inset-x-0 bottom-0 h-[max(88px,15vw)] bg-[url(/art/hills.svg)] bg-[length:auto_100%] bg-[position:right_bottom] bg-no-repeat"
        }
      />
    </div>
  );
}
