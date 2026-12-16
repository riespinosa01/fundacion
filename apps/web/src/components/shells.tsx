import type { ReactNode } from "react";
import { Header } from "./header";
import { Footer } from "./footer";
import { PlaceholderBanner } from "./banner";
import { Analytics } from "./analytics";
import { JsonLd } from "./ui";
import { es } from "@/content/es";
import { en } from "@/content/en";
import { site } from "@/content/site";
import { rutas } from "@/lib/routes";
import { organizacionJsonLd, sitioWebJsonLd } from "@/lib/seo";
import { fontBody, fontDisplay } from "@/styles/fonts";
import { paleta } from "@/styles/paleta";

function Html({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <html lang={lang} data-paleta={paleta} className={`${fontDisplay.variable} ${fontBody.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}

export function ShellEs({ children }: { children: ReactNode }) {
  const t = es;
  const r = rutas.es;
  return (
    <Html lang="es-EC">
      <PlaceholderBanner texto={t.banner} />
      <Header
        inicio={r.inicio}
        menu={t.nav.menu}
        saltar={t.nav.saltar}
        items={[
          { href: r.inicio, label: t.nav.inicio },
          { href: r.adopta, label: t.nav.adopta },
          { href: r.dona, label: t.nav.dona },
          { href: r.faqs, label: t.nav.faqs },
          { href: r.contacto, label: t.nav.contacto },
        ]}
        cta={{ href: r.dona, label: t.nav.cta }}
      />
      <main id="contenido">{children}</main>
      <Footer
        resumen={t.footer.resumen}
        grupos={[
          {
            titulo: t.footer.ayuda,
            links: [
              { href: `${r.dona}?frecuencia=mensual`, label: t.footer.apadrina },
              { href: r.hogarTemporal, label: t.footer.hogarTemporal },
              { href: r.voluntariado, label: t.footer.voluntariado },
            ],
          },
          {
            titulo: t.footer.fundacion,
            links: [
              { href: r.nosotros, label: t.footer.nosotros },
              { href: r.contacto, label: t.footer.contacto },
              { href: rutas.en.inicio, label: t.footer.english, lang: "en" },
            ],
          },
          {
            titulo: "Legal",
            links: [
              { href: r.privacidad, label: t.footer.privacidad },
              { href: r.terminos, label: t.footer.terminos },
            ],
          },
        ]}
        legal={`© ${new Date().getFullYear()} ${site.nombre}. ${site.ruc ? `RUC ${site.ruc}` : t.footer.ruc}. ${t.footer.derechos}`}
      />
      <JsonLd data={[organizacionJsonLd("es"), sitioWebJsonLd("es")]} />
    </Html>
  );
}

export function ShellEn({ children }: { children: ReactNode }) {
  const t = en;
  const r = rutas.en;
  return (
    <Html lang="en-US">
      <PlaceholderBanner texto={t.banner} />
      <Header
        inicio={r.inicio}
        menu={t.nav.menu}
        saltar={t.nav.saltar}
        items={[
          { href: r.inicio, label: t.nav.inicio },
          { href: r.nosotros, label: t.nav.nosotros },
          { href: r.dona, label: t.nav.dona },
        ]}
        extra={{ href: rutas.es.inicio, label: t.nav.espanol, lang: "es" }}
        cta={{ href: r.dona, label: t.nav.cta }}
      />
      <main id="contenido">{children}</main>
      <Footer
        resumen={t.footer.resumen}
        grupos={[
          {
            titulo: t.footer.fundacion,
            links: [
              { href: r.nosotros, label: t.footer.nosotros },
              { href: r.dona, label: t.footer.dona },
              { href: rutas.es.inicio, label: t.footer.espanol, lang: "es" },
            ],
          },
          {
            titulo: "Legal",
            links: [
              { href: r.privacidad, label: t.footer.privacidad },
              { href: r.terminos, label: t.footer.terminos },
            ],
          },
        ]}
        legal={`© ${new Date().getFullYear()} ${site.nombre}. ${site.ruc ? `RUC ${site.ruc}` : t.footer.ruc}. ${t.footer.derechos}`}
      />
      <JsonLd data={[organizacionJsonLd("en"), sitioWebJsonLd("en")]} />
    </Html>
  );
}
