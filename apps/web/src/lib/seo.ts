import type { Metadata } from "next";
import { site, sitioIndexable } from "@/content/site";
import { alternativa, type Lang } from "@/lib/routes";

const locales: Record<Lang, string> = { es: "es_EC", en: "en_US" };

export function absUrl(path: string) {
  return `${site.url}${path === "/" ? "" : path}` || site.url;
}

/**
 * Metadatos de una página: título, descripción, canonical, hreflang y Open Graph.
 * Mientras SITE_INDEXABLE no sea "true", todo el sitio sale con noindex.
 */
export function buildMetadata(opts: {
  lang: Lang;
  path: string;
  title: string;
  description: string;
  image?: string;
  noindex?: boolean;
}): Metadata {
  const es = opts.lang === "es" ? opts.path : alternativa(opts.path, "es");
  const en = opts.lang === "en" ? opts.path : alternativa(opts.path, "en");
  const languages: Record<string, string> = {};
  if (es) languages["es-EC"] = absUrl(es);
  if (en) languages["en-US"] = absUrl(en);
  if (es) languages["x-default"] = absUrl(es);
  const index = sitioIndexable && !opts.noindex;

  return {
    metadataBase: new URL(site.url),
    title: opts.title,
    description: opts.description,
    alternates: {
      canonical: absUrl(opts.path),
      languages: Object.keys(languages).length > 1 ? languages : undefined,
    },
    openGraph: {
      type: "website",
      siteName: site.nombre,
      locale: locales[opts.lang],
      url: absUrl(opts.path),
      title: opts.title,
      description: opts.description,
      images: [{ url: opts.image ?? "/og-default.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: opts.title, description: opts.description },
    robots: index
      ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 }
      : { index: false, follow: false },
  };
}

// ─── JSON-LD (schema.org) ──────────────────────────────────────────────────

export function organizacionJsonLd(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "NGO",
    "@id": `${site.url}/#organizacion`,
    name: site.nombre,
    url: site.url,
    logo: `${site.url}/logo.png`,
    email: site.email,
    telephone: site.whatsapp,
    foundingDate: site.fundadaEn,
    areaServed: { "@type": "City", name: site.ciudad },
    address: {
      "@type": "PostalAddress",
      addressLocality: site.ciudad,
      addressRegion: site.region,
      addressCountry: site.pais,
    },
    sameAs: Object.values(site.redes),
    knowsLanguage: ["es", "en"],
    knowsAbout: ["rescate animal", "adopción de perros", "adopción de gatos", "hogares temporales", "esterilización"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: lang === "es" ? "atención general" : "customer support",
      telephone: site.whatsapp,
      email: site.email,
      availableLanguage: ["Spanish", "English"],
      areaServed: site.pais,
    },
    description:
      lang === "es"
        ? `Fundación sin fines de lucro que rescata, cura y da en adopción a perros y gatos abandonados en ${site.ciudad}, Ecuador.`
        : `Nonprofit that rescues, treats and rehomes abandoned dogs and cats in ${site.ciudad}, Ecuador.`,
    potentialAction: {
      "@type": "DonateAction",
      target: absUrl(lang === "es" ? "/dona" : "/en/donate"),
      recipient: { "@id": `${site.url}/#organizacion` },
    },
  };
}

export function sitioWebJsonLd(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#sitio`,
    url: site.url,
    name: site.nombre,
    inLanguage: lang === "es" ? "es-EC" : "en-US",
    publisher: { "@id": `${site.url}/#organizacion` },
  };
}

export function migasJsonLd(items: { nombre: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.nombre,
      item: absUrl(it.path),
    })),
  };
}

export function faqJsonLd(preguntas: { pregunta: string; respuesta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: preguntas.map((p) => ({
      "@type": "Question",
      name: p.pregunta,
      acceptedAnswer: { "@type": "Answer", text: p.respuesta },
    })),
  };
}
