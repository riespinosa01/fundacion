/**
 * Textos del sitio en español.
 * TODO-CONTENIDO: todo este archivo es un borrador para aprobación. Lo que está entre
 * corchetes es un dato que falta. Ver docs/contenido-web.md para la lista de pendientes.
 *
 * Pauta AEO: cada sección abre con una respuesta directa de 1–2 frases (lo que un
 * buscador o asistente de IA citaría), y luego amplía.
 */
import { site } from "./site";

export const es = {
  nav: {
    inicio: "Inicio",
    adopta: "Adopta",
    dona: "Dona",
    faqs: "Preguntas frecuentes",
    contacto: "Contacto",
    cta: "Dona ahora",
    menu: "Menú",
    saltar: "Saltar al contenido",
  },
  footer: {
    resumen: `Rescatamos, curamos y buscamos familia para perros y gatos en ${site.ciudad}. [Frase de misión breve.]`,
    ayuda: "Ayuda",
    hogarTemporal: "Sé hogar temporal",
    voluntariado: "Voluntariado",
    apadrina: "Apadrina",
    fundacion: "Fundación",
    nosotros: "Nosotros",
    contacto: "Contacto",
    privacidad: "Privacidad",
    terminos: "Términos de donación",
    ruc: "RUC en trámite",
    derechos: "Todos los derechos reservados.",
    english: "English",
  },
  banner: "Contenido provisional: todos los textos e imágenes de este sitio están pendientes de aprobación.",

  inicio: {
    metaTitulo: `${site.nombre} | Rescate y adopción de perros y gatos en ${site.ciudad}`,
    metaDescripcion: `Fundación de rescate animal en ${site.ciudad}, Ecuador. Adopta un perro o gato, sé hogar temporal o apadrina un rescate con una donación mensual.`,
    eyebrow: `Rescate animal en ${site.ciudad}`,
    titulo: "Cada rescate empieza con alguien que decide ayudar",
    bajada:
      "[Somos una fundación que rescata perros y gatos en situación de calle, les da atención veterinaria y les busca una familia responsable.]",
    ctaAdopta: "Conoce a quienes buscan familia",
    ctaDona: "Apadrina un rescate",
    cifrasTitulo: "Nuestro trabajo en cifras",
    cifras: [
      { valor: "[000]", etiqueta: "animales rescatados" },
      { valor: "[000]", etiqueta: "adopciones responsables" },
      { valor: "[00]", etiqueta: "hogares temporales activos" },
    ],
    comoTitulo: "Cómo puedes ayudar",
    comoBajada: "Hay tres formas de sumarte. Todas cambian la vida de un animal.",
    formas: [
      {
        titulo: "Adopta",
        texto: "[Dale un hogar definitivo a un perro o gato rescatado, esterilizado y vacunado.]",
        cta: "Ver animales",
      },
      {
        titulo: "Dona o apadrina",
        texto: "[Con $10 al mes cubres la comida y las vacunas de un rescate. Puedes donar una vez o cada mes.]",
        cta: "Donar",
      },
      {
        titulo: "Sé hogar temporal",
        texto: "[Recibe a un animal en tu casa mientras encuentra familia. Nosotros cubrimos los gastos veterinarios.]",
        cta: "Quiero ser hogar",
      },
    ],
    destacadosTitulo: "Buscan familia",
    destacadosCta: "Ver todos",
    transparenciaTitulo: "Cuentas claras",
    transparenciaTexto:
      "[Publicamos en qué se usa cada dólar: atención veterinaria, alimento, esterilizaciones y transporte. Cada animal tiene su historial de gastos.]",
    ctaFinalTitulo: "Tu aporte mensual sostiene cada rescate",
    ctaFinalTexto: "[Los gastos veterinarios no esperan. Una donación mensual nos permite decir que sí al próximo rescate.]",
    ctaFinalBoton: "Quiero apadrinar",
  },

  adopta: {
    metaTitulo: `Adopta un perro o gato en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Perros y gatos rescatados en ${site.ciudad} que buscan familia. Todos se entregan esterilizados, vacunados y desparasitados.`,
    titulo: "Adopta un perro o gato",
    bajada:
      "[Todos nuestros animales se entregan esterilizados, vacunados y desparasitados. La adopción no tiene costo; pedimos un compromiso de cuidado responsable.]",
    filtros: { todos: "Todos", perro: "Perros", gato: "Gatos" },
    vacio: "Por ahora no hay animales publicados en esta categoría.",
    procesoTitulo: "¿Cómo es el proceso de adopción?",
    proceso: [
      "[Llenas la solicitud de adopción del animal que te interesa.]",
      "[Te contactamos por WhatsApp para una entrevista corta.]",
      "[Coordinamos una visita al hogar, presencial o por video.]",
      "[Firmamos el compromiso de adopción y te acompañamos en los primeros meses.]",
    ],
    hogarCtaTitulo: "¿No puedes adoptar? Sé hogar temporal",
    hogarCtaTexto: "[Recibe a un animal por unas semanas mientras encuentra familia. Cubrimos alimento y veterinario.]",
    hogarCtaBoton: "Quiero ser hogar temporal",
  },

  animal: {
    edad: "Edad",
    sexo: "Sexo",
    tamano: "Tamaño",
    esterilizado: "Esterilizado",
    si: "Sí",
    no: "No",
    historia: "Su historia",
    personalidad: "Personalidad",
    necesidades: "Cuidados especiales",
    solicitar: "Solicitar adopción",
    apadrinar: (n: string) => `Apadrina a ${n}`,
    apadrinarTexto: (n: string) => `¿No puedes adoptar? Con una donación mensual cubres los cuidados de ${n} hasta que encuentre familia.`,
    compartir: "Compartir por WhatsApp",
    volver: "Volver a adopciones",
    estados: {
      en_adopcion: "En adopción",
      reservado: "Reservado",
      en_hogar_temporal: "En hogar temporal",
      en_tratamiento: "En tratamiento",
      rescatado: "Recién rescatado",
      adoptado: "Adoptado",
      fallecido: "",
    } as Record<string, string>,
    sexos: { macho: "Macho", hembra: "Hembra", desconocido: "Por confirmar" } as Record<string, string>,
    tamanos: { pequeno: "Pequeño", mediano: "Mediano", grande: "Grande" } as Record<string, string>,
    especies: { perro: "Perro", gato: "Gato", otro: "Otro" } as Record<string, string>,
  },

  dona: {
    metaTitulo: `Dona o apadrina un rescate | ${site.nombre}`,
    metaDescripcion: `Dona una vez o cada mes a ${site.nombre}. Tu aporte cubre atención veterinaria, alimento y esterilizaciones de perros y gatos rescatados en ${site.ciudad}.`,
    titulo: "Dona o apadrina un rescate",
    bajada:
      "[Tu donación paga atención veterinaria, alimento y esterilizaciones. Una donación mensual (padrinazgo) nos permite planificar y decir que sí a más rescates.]",
    impactoTitulo: "Qué cubre tu aporte",
    impacto: [
      { monto: "$5", texto: "[Una semana de alimento para un rescate.]" },
      { monto: "$10", texto: "[Vacunas y desparasitación de un cachorro.]" },
      { monto: "$25", texto: "[Una consulta veterinaria con exámenes básicos.]" },
      { monto: "$50", texto: "[Una esterilización completa.]" },
    ],
    otrasTitulo: "Otras formas de ayudar",
    otras: [
      { titulo: "Sé hogar temporal", texto: "[Abre tu casa a un rescate por unas semanas.]", cta: "Quiero ser hogar" },
      { titulo: "Voluntariado", texto: "[Ayuda en traslados, ferias de adopción o redes sociales.]", cta: "Quiero ayudar" },
    ],
    faqsTitulo: "Preguntas sobre donaciones",
  },

  form: {
    frecuencia: "Frecuencia",
    mensual: "Cada mes",
    unica: "Una vez",
    monto: "Monto (USD)",
    otroMonto: "Otro monto",
    apadrinando: (n: string) => `Apadrinas a ${n}`,
    quitarAnimal: "Donar a la fundación en general",
    nombre: "Nombre completo",
    email: "Correo electrónico",
    whatsapp: "WhatsApp (opcional)",
    pais: "País",
    metodo: "Forma de pago",
    tarjeta: "Tarjeta de crédito o débito",
    transferencia: "Transferencia bancaria",
    consentimientoEmail: "Quiero recibir novedades de los rescates por correo.",
    aceptoTerminos: "Acepto los términos de donación",
    consentimientoRecurrente:
      "Autorizo un cargo mensual por este monto a mi tarjeta, que se guarda de forma segura con Payphone. Puedo cancelarlo cuando quiera escribiendo a",
    continuar: "Continuar",
    procesando: "Procesando…",
    pagarCon: "Paga de forma segura con Payphone",
    resumen: (monto: string, mensual: boolean) => (mensual ? `${monto} cada mes` : `${monto} una vez`),
    errorGenerico: "No pudimos procesar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.",
    errorMonto: "Ingresa un monto válido.",
    transferenciaTitulo: "Datos para tu transferencia",
    transferenciaTexto:
      "Registramos tu donación. Transfiere a esta cuenta y envíanos el comprobante por WhatsApp para confirmarla.",
    transferenciaMensual: "Te enviaremos un recordatorio cada mes en esta fecha.",
    enviarComprobante: "Enviar comprobante por WhatsApp",
    banco: "Banco",
    tipoCuenta: "Tipo de cuenta",
    numeroCuenta: "Número",
    titular: "Titular",
    identificacion: "RUC / Cédula",
    seguridad: "Los datos de tu tarjeta los procesa Payphone. Nunca pasan por nuestros servidores.",
    demo: "Modo de prueba: aún no hay base de datos conectada, así que esta donación no se guardó.",
  },

  confirmacion: {
    metaTitulo: "Confirmando tu donación",
    verificando: "Estamos confirmando tu pago…",
    aprobado: "¡Gracias! Tu donación fue aprobada.",
    aprobadoMensual: "¡Gracias! Tu padrinazgo mensual está activo.",
    sinTarjeta:
      "Tu primer aporte fue aprobado, pero no pudimos guardar la tarjeta para los próximos meses. Te escribiremos para coordinar.",
    rechazado: "El pago no se completó. No se hizo ningún cargo.",
    reintentar: "Intentar de nuevo",
    volver: "Volver al inicio",
  },

  gracias: {
    metaTitulo: "Gracias por tu donación",
    titulo: "¡Gracias por sumarte!",
    texto: "[Mensaje de agradecimiento. Contar qué pasa ahora: recibo por correo, novedades del rescate, cómo cancelar.]",
    compartir: "Cuéntale a alguien",
    volver: "Volver al inicio",
  },

  faqs: {
    metaTitulo: `Preguntas frecuentes | ${site.nombre}`,
    metaDescripcion: `Respuestas sobre adopción, donaciones, hogar temporal y voluntariado en ${site.nombre}, ${site.ciudad}.`,
    titulo: "Preguntas frecuentes",
    bajada: "Si no encuentras tu respuesta, escríbenos por WhatsApp.",
    actualizado: "Última actualización",
    grupos: [
      {
        titulo: "Adopción",
        preguntas: [
          {
            pregunta: "¿Cuánto cuesta adoptar un perro o gato?",
            respuesta:
              "[Adoptar no tiene costo. Los animales se entregan esterilizados, vacunados y desparasitados. Puedes dejar una donación voluntaria para ayudar al próximo rescate.]",
          },
          {
            pregunta: "¿Qué requisitos hay para adoptar?",
            respuesta:
              "[Ser mayor de edad, vivir en Quito o sus valles, contar con el acuerdo de todas las personas del hogar y aceptar una visita y el seguimiento posterior.]",
          },
          {
            pregunta: "¿Cuánto tarda el proceso de adopción?",
            respuesta: "[Normalmente entre una y dos semanas desde que envías la solicitud.]",
          },
        ],
      },
      {
        titulo: "Donaciones",
        preguntas: [
          {
            pregunta: "¿En qué se usa mi donación?",
            respuesta:
              "[En atención veterinaria, medicinas, alimento, esterilizaciones y transporte. Publicamos los gastos por animal y por campaña.]",
          },
          {
            pregunta: "¿Qué es apadrinar?",
            respuesta:
              "Apadrinar es donar un monto fijo cada mes. Puedes apadrinar a un animal en particular o a la fundación en general, y cancelar cuando quieras.",
          },
          {
            pregunta: "¿Cómo cancelo mi donación mensual?",
            respuesta: `Escríbenos a ${site.email} o por WhatsApp y la cancelamos el mismo día. No hay permanencia mínima.`,
          },
          {
            pregunta: "¿Es seguro donar con tarjeta?",
            respuesta:
              "Sí. Los pagos los procesa Payphone, una pasarela ecuatoriana. Los datos de tu tarjeta nunca pasan por nuestros servidores.",
          },
          {
            pregunta: "¿Puedo donar por transferencia?",
            respuesta:
              "Sí. Elige «Transferencia bancaria» en el formulario de donación y te mostraremos los datos de la cuenta.",
          },
          {
            pregunta: "¿Recibo un comprobante?",
            respuesta: "[Sí, te enviamos un recibo por correo. Cuando tengamos RUC emitiremos comprobantes oficiales.]",
          },
        ],
      },
      {
        titulo: "Hogar temporal y voluntariado",
        preguntas: [
          {
            pregunta: "¿Qué es un hogar temporal?",
            respuesta:
              "[Es una casa que recibe a un animal rescatado mientras encuentra familia definitiva. La fundación cubre alimento y atención veterinaria.]",
          },
          {
            pregunta: "¿Cuánto tiempo dura un hogar temporal?",
            respuesta: "[Entre dos semanas y tres meses, según el animal. Tú decides cuándo estás disponible.]",
          },
          {
            pregunta: "¿Cómo puedo ser voluntario?",
            respuesta: "[Llena el formulario de voluntariado y te contactamos según las necesidades del momento.]",
          },
        ],
      },
    ],
  },

  contacto: {
    metaTitulo: `Contacto | ${site.nombre}`,
    metaDescripcion: `Escríbenos por WhatsApp o correo. ${site.nombre}, rescate animal en ${site.ciudad}, Ecuador.`,
    titulo: "Contacto",
    bajada: "La forma más rápida de hablar con nosotros es por WhatsApp.",
    whatsapp: "Escríbenos por WhatsApp",
    email: "Correo",
    redes: "Redes sociales",
    ubicacion: "Ubicación",
    ubicacionTexto: `[Sector], ${site.ciudad}, Ecuador. No tenemos refugio abierto al público: los animales viven en hogares temporales.`,
    horario: "Horario de respuesta",
    horarioTexto: "[Lunes a sábado, de 9:00 a 18:00.]",
    rescateTitulo: "¿Encontraste un animal en peligro?",
    rescateTexto:
      "[Explicar qué hacer y qué no podemos atender. Ej.: envíanos foto y ubicación por WhatsApp; evaluamos según nuestra capacidad.]",
  },

  hogar: {
    metaTitulo: `Sé hogar temporal en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Recibe a un perro o gato rescatado en tu casa mientras encuentra familia. ${site.nombre} cubre alimento y veterinario.`,
    titulo: "Sé hogar temporal",
    bajada:
      "[Un hogar temporal recibe a un animal rescatado mientras encuentra familia. Nosotros cubrimos alimento y atención veterinaria; tú le das cariño y un lugar seguro.]",
    queTitulo: "Qué cubrimos y qué necesitas",
    que: [
      "[Cubrimos alimento, medicinas y veterinario.]",
      "[Te acompañamos por WhatsApp durante toda la estancia.]",
      "[Necesitas un espacio seguro y tiempo para su cuidado diario.]",
    ],
    formTitulo: "Cuéntanos sobre tu hogar",
  },

  voluntariado: {
    metaTitulo: `Voluntariado | ${site.nombre}`,
    metaDescripcion: `Súmate como voluntario a ${site.nombre}: traslados, ferias de adopción, fotografía y redes sociales en ${site.ciudad}.`,
    titulo: "Voluntariado",
    bajada: "[Hay muchas formas de ayudar además de adoptar o donar. Cuéntanos qué te gustaría hacer.]",
    formTitulo: "Quiero ser voluntario",
  },

  nosotros: {
    metaTitulo: `Nosotros | ${site.nombre}`,
    metaDescripcion: `Quiénes somos y cómo trabajamos. ${site.nombre} rescata perros y gatos en ${site.ciudad} desde ${site.fundadaEn}.`,
    titulo: "Quiénes somos",
    cuerpo: [
      { h: "Nuestra historia", p: "[Cómo nació la fundación, quién la fundó y por qué.]" },
      { h: "Misión", p: "[Misión en una o dos frases.]" },
      { h: "Cómo trabajamos", p: "[Rescate, atención veterinaria, hogares temporales, adopción responsable y seguimiento.]" },
      { h: "Equipo", p: "[Nombres y roles del equipo y de los socios fundadores.]" },
      { h: "Transparencia", p: "[Estado legal (personería en trámite), RUC, y dónde se publican los informes de gastos.]" },
    ],
  },

  formularios: {
    nombre: "Nombre completo",
    whatsapp: "WhatsApp",
    email: "Correo electrónico",
    sector: "Sector o barrio",
    vivienda: "Tipo de vivienda",
    viviendas: ["Casa con patio", "Casa sin patio", "Departamento"],
    especies: "¿Qué animales puedes recibir?",
    perros: "Perros",
    gatos: "Gatos",
    tamanos: "Tamaños",
    otrosAnimales: "¿Tienes otros animales? ¿Cuáles?",
    ninos: "Hay niños en casa",
    transporte: "Puedo transportar al animal",
    tratamiento: "Puedo cuidar a un animal en tratamiento médico",
    capacidad: "¿Cuántos animales a la vez?",
    areas: "¿En qué te gustaría ayudar?",
    areasOpciones: ["Traslados", "Ferias de adopción", "Fotografía", "Redes sociales", "Eventos y rifas", "Otro"],
    disponibilidad: "Disponibilidad",
    mensaje: "Cuéntanos algo más (opcional)",
    porQue: "¿Por qué quieres adoptar a este animal?",
    otrosEnCasa: "¿Quiénes viven en tu casa? ¿Hay otros animales?",
    consentimiento: "Acepto que me contacten por WhatsApp sobre esta solicitud.",
    enviar: "Enviar",
    enviando: "Enviando…",
    exito: "¡Gracias! Recibimos tu información y te escribiremos por WhatsApp.",
    demo: "Modo de prueba: aún no hay base de datos conectada, así que este formulario no se guardó.",
    error: "No pudimos enviar el formulario. Intenta de nuevo o escríbenos por WhatsApp.",
    solicitudTitulo: (n: string) => `Solicitud de adopción: ${n}`,
  },

  legal: {
    privacidadTitulo: "Política de privacidad",
    privacidadMeta: `Cómo ${site.nombre} trata tus datos personales.`,
    privacidad: [
      { h: "Responsable", p: `[${site.nombre}, RUC en trámite, ${site.ciudad}, Ecuador. Contacto: ${site.email}.]` },
      { h: "Qué datos recogemos", p: "[Nombre, correo, WhatsApp y país al donar o llenar formularios. No guardamos datos de tarjeta: los procesa Payphone.]" },
      { h: "Para qué los usamos", p: "[Procesar donaciones, coordinar adopciones y hogares temporales, y enviar novedades si lo autorizas.]" },
      { h: "Tus derechos", p: "[Acceso, rectificación, eliminación y oposición según la Ley Orgánica de Protección de Datos Personales del Ecuador. Escríbenos para ejercerlos.]" },
    ],
    terminosTitulo: "Términos de donación",
    terminosMeta: `Condiciones de las donaciones únicas y mensuales a ${site.nombre}.`,
    terminos: [
      { h: "Donaciones únicas", p: "[Se cobran una sola vez. Las donaciones no son reembolsables salvo error en el cobro.]" },
      { h: "Donaciones mensuales", p: "[Se cobran cada mes en la misma fecha hasta que las canceles. Puedes cancelar en cualquier momento escribiendo a nuestro correo o WhatsApp.]" },
      { h: "Tarjeta guardada", p: "[Para cobrar cada mes, Payphone guarda un identificador seguro de tu tarjeta (token). Nosotros nunca vemos el número completo.]" },
      { h: "Comprobantes", p: "[Enviamos un recibo por correo. Comprobantes tributarios disponibles cuando la fundación tenga RUC.]" },
    ],
  },
};

export type Dict = typeof es;
