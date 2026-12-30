import { Img } from "@/components/ui/Img";
import { getPhoto } from "@/lib/photo";
import type { Locale } from "@/types/content";

/**
 * The bandeja photo in a window of the coffee town: white frame, two painted shutters that open once on load (CSS
 * only, in globals.css) and a flower box. The photo keeps `priority`, though the town drawing behind it is the
 * larger paint (the LCP element). Everything else here is decoration.
 */
export function HeroWindow({ locale }: { locale: Locale }) {
  return (
    <div data-testid="hero-window" className="relative mx-[clamp(3.6rem,8vw,7rem)] pb-12">
      <div className="relative aspect-[1/.92] border-[11px] border-white bg-brown-800 outline-7 outline-blue-700 outline-solid md:aspect-square md:border-16">
        <Img
          photo={getPhoto("dishes/bandeja-paisa")}
          locale={locale}
          sizes="(min-width: 1152px) 333px, (min-width: 768px) 33vw, 70vw"
          priority
          className="absolute inset-0 h-full w-full object-cover object-[46%_50%]"
        />
        {(["shutter-l", "shutter-r"] as const).map((side) => (
          <div key={side} aria-hidden="true" className={`shutter ${side}`}>
            <i />
            <i />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-[-4%] bottom-0 z-10 aspect-[600/110] bg-[url(/art/flowers.svg)] bg-contain bg-no-repeat"
      />
    </div>
  );
}
