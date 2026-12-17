import { Mail, Phone } from "lucide-react";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { restaurant } from "@/data/restaurant";
import { telHref } from "@/lib/links";

/** Phone and email for large orders. Always shown, with or without the form. */
export function CateringContact({ label }: { label: string }) {
  return (
    <div className="mt-6" data-testid="catering-contact">
      <p className="font-bold">{label}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <TrackedLink href={telHref()} event="click_call" params={{ location: "visit" }} variant="primary">
          <Phone aria-hidden="true" size={18} />
          {restaurant.phone.display}
        </TrackedLink>
        <a
          href={`mailto:${restaurant.email}`}
          className="inline-flex min-h-11 items-center gap-2 font-bold text-green-900 underline underline-offset-4 hover:text-terra-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900"
        >
          <Mail aria-hidden="true" size={18} />
          {restaurant.email}
        </a>
      </div>
    </div>
  );
}
