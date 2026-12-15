/**
 * English copy: only the donation-related pages (Ad Grants landing pages for US donors).
 * TODO-CONTENIDO: draft for approval. Bracketed text is missing information.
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
    resumen: `We rescue, heal and rehome dogs and cats in ${site.ciudad}, Ecuador. [Short mission sentence.]`,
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
    metaTitulo: `${site.nombre} | Help rescue dogs and cats in ${site.ciudad}, Ecuador`,
    metaDescripcion: `Sponsor a rescued dog or cat in ${site.ciudad}, Ecuador. Your monthly gift pays for vet care, food and spay/neuter surgeries.`,
    eyebrow: `Animal rescue in ${site.ciudad}, Ecuador`,
    titulo: "Sponsor a rescue dog or cat in Ecuador",
    bajada:
      "[We are a small, volunteer-led rescue in Quito. We take dogs and cats off the street, give them veterinary care and find them responsible homes.]",
    cta: "Become a monthly sponsor",
    ctaSecundario: "About us",
    cifrasTitulo: "Our work in numbers",
    cifras: [
      { valor: "[000]", etiqueta: "animals rescued" },
      { valor: "[000]", etiqueta: "adoptions" },
      { valor: "[00]", etiqueta: "active foster homes" },
    ],
    porQueTitulo: "Why your gift goes far here",
    porQue: [
      { titulo: "[Lower costs]", texto: "[A full vet check-up in Quito costs about $25. Your dollars go further.]" },
      { titulo: "[Full transparency]", texto: "[We publish every expense per animal and per campaign.]" },
      { titulo: "[Cancel anytime]", texto: "[Monthly gifts can be canceled at any time with one email.]" },
    ],
    ctaFinalTitulo: "$10 a month feeds and vaccinates a rescue",
    ctaFinalBoton: "Donate monthly",
  },

  nosotros: {
    metaTitulo: `About us | ${site.nombre}`,
    metaDescripcion: `Who we are and how we work. ${site.nombre} rescues dogs and cats in ${site.ciudad}, Ecuador.`,
    titulo: "About us",
    cuerpo: [
      { h: "Our story", p: "[How and why the organization started.]" },
      { h: "Mission", p: "[Mission in one or two sentences.]" },
      { h: "How we work", p: "[Rescue, vet care, foster homes, responsible adoption and follow-up.]" },
      { h: "Team", p: "[Team members and founding partners.]" },
      { h: "Legal status", p: "[Registration with the Ecuadorian government in progress. US tax-deductible giving is not available yet.]" },
    ],
  },

  dona: {
    metaTitulo: `Donate to rescue dogs and cats in Ecuador | ${site.nombre}`,
    metaDescripcion: `Give once or monthly to ${site.nombre}. Your donation pays for vet care, food and spay/neuter surgeries for rescued animals in ${site.ciudad}, Ecuador.`,
    titulo: "Donate or sponsor a rescue",
    bajada:
      "[Your gift pays for vet care, food and spay/neuter surgeries. A monthly gift lets us plan ahead and say yes to more rescues.]",
    impactoTitulo: "What your gift covers",
    impacto: [
      { monto: "$5", texto: "[One week of food for a rescue.]" },
      { monto: "$10", texto: "[Vaccines and deworming for a puppy.]" },
      { monto: "$25", texto: "[A vet visit with basic lab work.]" },
      { monto: "$50", texto: "[A complete spay or neuter surgery.]" },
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
        respuesta: "[Vet care, medicine, food, spay/neuter surgeries and transport. We publish expenses per animal and per campaign.]",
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
    texto: "[Thank-you message. Explain what happens next: email receipt, rescue updates, how to cancel.]",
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
