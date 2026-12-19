/**
 * English copy: only the donation-related pages (Ad Grants landing pages for US donors).
 * TODO-CONTENIDO: draft for approval (first SEO/AEO copy pass, Dec 2026). Bracketed text is
 * information only the organization can provide. Claims to confirm: what each amount covers,
 * and the ~$25 cost of a vet visit in Quito.
 *
 * Audience: US donors arriving from search or Google Ad Grants. Lead with "Ecuador" and
 * "dog/cat rescue" (what they search for), answer cost/safety/tax questions up front.
 *
 * Legal note: donations to an Ecuadorian organization are NOT tax-deductible in the US.
 * Do not claim deductibility until a fiscal sponsorship agreement is signed (see docs/plan.md, phase 5).
 */
import { site } from "./site";
import type { Dict } from "./es";

export const en = {
  nav: {
    inicio: "Home",
    nosotros: "About us",
    dona: "Donate",
    cta: "Donate now",
    menu: "Menu",
    saltar: "Skip to content",
    espanol: "Español",
  },
  footer: {
    resumen: `${site.nombre} is a nonprofit that rescues, treats and rehomes abandoned dogs and cats in ${site.ciudad}, Ecuador.`,
    fundacion: "Organization",
    nosotros: "About us",
    dona: "Donate",
    privacidad: "Privacy",
    terminos: "Donation terms",
    ruc: "Registration in progress",
    derechos: "All rights reserved.",
    espanol: "Sitio en español",
  },
  banner: "Placeholder content: all text and images on this site are pending approval.",

  inicio: {
    metaTitulo: `Dog and cat rescue in ${site.ciudad}, Ecuador | ${site.nombre}`,
    metaDescripcion: `Sponsor a rescued dog or cat in ${site.ciudad}, Ecuador, from $${site.montosMensuales[0]} a month. Your gift pays for vet care, food and spay/neuter surgeries. Cancel anytime.`,
    eyebrow: `Animal rescue in ${site.ciudad}, Ecuador`,
    titulo: `Sponsor a rescued dog or cat in ${site.ciudad}, Ecuador`,
    bajada: `${site.nombre} is a small nonprofit rescue in ${site.ciudad}. We take abandoned dogs and cats off the street, get them vet care and find them loving homes. A monthly gift keeps that work going.`,
    cta: `Sponsor a rescue from $${site.montosMensuales[0]}/month`,
    ctaSecundario: "About us",
    cifrasTitulo: "Our work in numbers",
    cifras: [
      { valor: "[000]", etiqueta: "animals rescued" },
      { valor: "[000]", etiqueta: "adoptions" },
      { valor: "[00]", etiqueta: "active foster homes" },
    ],
    porQueTitulo: "Why does your gift go further in Ecuador?",
    porQue: [
      { titulo: "Lower costs", texto: "A vet visit with basic lab work costs about $25 in Quito, so every dollar pays for more care than it would in the US." },
      { titulo: "Full transparency", texto: "We record every expense per animal and per campaign, and publish the reports." },
      { titulo: "Cancel anytime", texto: "No minimum commitment. Cancel a monthly gift with one email or WhatsApp message." },
    ],
    ctaFinalTitulo: "$10 a month vaccinates and deworms a rescued puppy",
    ctaFinalBoton: "Donate monthly",
  },

  nosotros: {
    metaTitulo: `About us: animal rescue in ${site.ciudad}, Ecuador | ${site.nombre}`,
    metaDescripcion: `Meet ${site.nombre}, a nonprofit rescuing dogs and cats in ${site.ciudad}, Ecuador, since ${site.fundadaEn}: how we work, our team and our legal status.`,
    titulo: "About us",
    bajada: `${site.nombre} is a nonprofit that rescues, treats and rehomes abandoned dogs and cats in ${site.ciudad}, Ecuador, since ${site.fundadaEn}.`,
    cuerpo: [
      { h: "Our story", p: "[How and why the organization started.]" },
      { h: "Mission", p: `[Draft:] That no rescued dog or cat in ${site.ciudad} goes without vet care or the chance of a responsible family.` },
      {
        h: "How do we work?",
        p: "We rescue animals from the street or from abuse, take them to the vet and spay or neuter them. While they recover they live in foster homes. When they are ready, we find them a family through a responsible adoption process and follow up afterwards.",
      },
      { h: "Team", p: "[Team members and founding partners.]" },
      { h: "Legal status", p: "[Registration with the Ecuadorian government in progress. US tax-deductible giving is not available yet.]" },
    ],
  },

  dona: {
    metaTitulo: `Donate to dog and cat rescue in Ecuador | ${site.nombre}`,
    metaDescripcion: `Give once or monthly to rescued dogs and cats in ${site.ciudad}, Ecuador. Your gift pays for vet care, food and spay/neuter surgeries. Secure, in US dollars.`,
    titulo: "Donate to rescued dogs and cats in Ecuador",
    bajada:
      "Your gift pays for vet care, food and spay/neuter surgeries. A monthly gift lets us plan ahead and say yes to more rescues.",
    confianza: ["Secure payment by Payphone", "Charged in US dollars", "Cancel monthly gifts anytime"],
    impactoTitulo: "What does your gift cover?",
    impacto: [
      { monto: "$5", texto: "One week of food for a rescue." },
      { monto: "$10", texto: "Vaccines and deworming for a puppy." },
      { monto: "$25", texto: "A vet visit with basic lab work." },
      { monto: "$50", texto: "A complete spay or neuter surgery." },
    ],
    aviso:
      "Donations are processed in US dollars by Payphone, a payment processor in Ecuador. They are not tax-deductible in the United States.",
    faqsTitulo: "Donation questions",
    faqs: [
      {
        pregunta: "Is my donation tax-deductible in the US?",
        respuesta:
          "No. We are an Ecuadorian organization and do not yet have a US fiscal sponsor, so donations are not tax-deductible in the United States.",
      },
      {
        pregunta: "What currency will I be charged in?",
        respuesta: "US dollars. Ecuador uses the US dollar, so there is no currency conversion. Your bank may still apply an international transaction fee.",
      },
      {
        pregunta: "How do I cancel a monthly donation?",
        respuesta: `Email ${site.email} or message us on WhatsApp and we cancel it the same day. There is no minimum commitment.`,
      },
      {
        pregunta: "Is it safe to give by card?",
        respuesta: "Yes. Payments are processed by Payphone. Your card details never touch our servers.",
      },
      {
        pregunta: "What is my donation used for?",
        respuesta: "Vet care, medicine, food, spay/neuter surgeries and transport for rescued animals in Quito. We record every expense per animal and per campaign and publish the reports.",
      },
      {
        pregunta: "Can I sponsor a specific animal?",
        respuesta: "Yes. Each animal's profile on our Spanish-language adoption page has a sponsor button. You can also give to the organization in general, and we direct your gift where it is needed most.",
      },
    ],
  },

  form: {
    frecuencia: "Frequency",
    mensual: "Monthly",
    unica: "One time",
    monto: "Amount (USD)",
    otroMonto: "Other amount",
    apadrinando: (n: string) => `You are sponsoring ${n}`,
    quitarAnimal: "Give to the organization instead",
    paso: (n: number, total: number) => `Step ${n} of ${total}`,
    tusDatos: "Your details",
    cambiar: "Change",
    nombre: "Full name",
    email: "Email",
    whatsapp: "Phone / WhatsApp (optional)",
    pais: "Country",
    metodo: "Payment method",
    tarjeta: "Credit or debit card",
    transferencia: "Bank transfer (Ecuador)",
    consentimientoEmail: "Send me rescue updates by email.",
    aceptoTerminos: "I accept the donation terms",
    consentimientoRecurrente:
      "I authorize a monthly charge of this amount to my card, stored securely by Payphone. I can cancel anytime by emailing",
    continuar: "Continue",
    donar: (resumen: string) => `Give ${resumen}`,
    procesando: "Processing…",
    pagarCon: "Pay securely with Payphone",
    resumen: (monto: string, mensual: boolean) => (mensual ? `${monto} per month` : `${monto} one time`),
    errorGenerico: "We couldn't process your request. Please try again or contact us.",
    errorMonto: "Please enter a valid amount.",
    transferenciaTitulo: "Bank transfer details",
    transferenciaTexto: "We recorded your pledge. Please transfer to this account and send us the receipt to confirm it.",
    transferenciaMensual: "We will send you a reminder every month on this date.",
    enviarComprobante: "Send receipt via WhatsApp",
    banco: "Bank",
    tipoCuenta: "Account type",
    numeroCuenta: "Account number",
    titular: "Account holder",
    identificacion: "Tax ID",
    seguridad: "Your card details are processed by Payphone and never touch our servers.",
    demo: "Test mode: no database is connected yet, so this donation was not saved.",
  } satisfies Dict["form"],

  confirmacion: {
    metaTitulo: "Confirming your donation",
    verificando: "Confirming your payment…",
    aprobado: "Thank you! Your donation was approved.",
    aprobadoMensual: "Thank you! Your monthly sponsorship is active.",
    sinTarjeta: "Your first gift was approved, but we couldn't save your card for future months. We'll contact you.",
    rechazado: "The payment was not completed. You have not been charged.",
    reintentar: "Try again",
    volver: "Back to home",
  } satisfies Dict["confirmacion"],

  gracias: {
    metaTitulo: "Thank you for your donation",
    titulo: "Thank you for joining us!",
    texto:
      "You'll get an email with a summary of your gift, and we'll share how the rescues you support are doing. If you give monthly, you can cancel anytime by email or WhatsApp.",
    compartir: "Tell a friend",
    volver: "Back to home",
  } satisfies Dict["gracias"],

  legal: {
    privacidadTitulo: "Privacy policy",
    privacidadMeta: `How ${site.nombre} handles your personal data.`,
    privacidad: [
      { h: "Who we are", p: `[${site.nombre}, registration in progress, ${site.ciudad}, Ecuador. Contact: ${site.email}.]` },
      { h: "What we collect", p: "[Name, email, phone and country when you donate. We never store card numbers: Payphone processes them.]" },
      { h: "How we use it", p: "[To process donations, send receipts and, if you agree, send rescue updates.]" },
      { h: "Your rights", p: "[Access, correction and deletion under Ecuador's Personal Data Protection Law. Contact us to exercise them.]" },
    ],
    terminosTitulo: "Donation terms",
    terminosMeta: `Terms for one-time and monthly donations to ${site.nombre}.`,
    terminos: [
      { h: "One-time gifts", p: "[Charged once. Donations are non-refundable except in case of a billing error.]" },
      { h: "Monthly gifts", p: "[Charged monthly on the same date until you cancel. Cancel anytime by email or WhatsApp.]" },
      { h: "Saved card", p: "[To charge monthly, Payphone stores a secure token of your card. We never see the full number.]" },
      { h: "Tax status", p: "Donations are not tax-deductible in the United States." },
    ],
  },
};
