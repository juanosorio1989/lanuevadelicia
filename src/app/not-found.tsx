import type { Metadata } from "next";
import Link from "next/link";
import { Chambrana } from "@/components/layout/Chambrana";
import { PageHeader } from "@/components/layout/PageHeader";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

const linkClass =
  "inline-flex min-h-11 items-center justify-center rounded-control px-6 py-2 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900";
const primary = `${linkClass} bg-terra-700 text-white hover:bg-green-900`;
const outline = `${linkClass} border-2 border-green-900 text-green-900 hover:bg-green-900 hover:text-cream-50`;

export const metadata: Metadata = { title: "404 | La Nueva Delicia" };

// COPY-REVIEW: the 404 copy is Claude's draft.
// Single bilingual 404 (Spanish first). Next writes it to out/404.html.
export default function NotFound() {
  return (
    <html lang="es" className={fontVariables}>
      <body className="bg-cream-50 text-charcoal-900">
        <Chambrana />
        <main>
          <section lang="es" aria-labelledby="nf-es">
            <PageHeader preloadArt={false} eyebrow="404" titleId="nf-es" title="Página no encontrada" lead="No encontramos lo que buscas. Prueba con estos enlaces:">
              <p className="mt-5 flex flex-wrap gap-3">
                <Link href="/es/menu/" className={primary}>
                  Ver el menú
                </Link>
                <Link href="/es/visit/" className={outline}>
                  Visítanos
                </Link>
              </p>
            </PageHeader>
          </section>
          <section lang="en" aria-labelledby="nf-en" className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
            <h2 id="nf-en" className="text-section">
              Page not found
            </h2>
            <p className="mt-2 text-lg">We could not find what you were looking for. Try these links:</p>
            <p className="mt-5 flex flex-wrap gap-3">
              <Link href="/en/menu/" className={primary}>
                See the menu
              </Link>
              <Link href="/en/visit/" className={outline}>
                Visit us
              </Link>
            </p>
          </section>
        </main>
      </body>
    </html>
  );
}
