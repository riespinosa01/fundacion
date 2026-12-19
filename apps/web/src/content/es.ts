/**
 * Textos del sitio en español.
 *
 * TODO-CONTENIDO: borrador para aprobación (primera pasada de copy SEO/AEO, dic. 2026).
 * Lo que sigue entre corchetes es un dato que solo la fundación puede dar (nombre, cifras,
 * historia, equipo, sector, horario, datos bancarios) o un texto legal que debe revisar
 * un abogado. Antes de publicar, confirmar estas afirmaciones, que el copy da por ciertas:
 * - Adoptar no tiene costo y se entrega esterilizado, vacunado y desparasitado.
 * - Lo que cubre cada monto ($5 alimento, $10 vacunas, $25 consulta, $50 esterilización).
 * - Requisitos y plazos de adopción; se acepta adoptar en departamento; devolución a la fundación.
 * - El hogar temporal dura de dos semanas a tres meses y tiene prioridad para adoptar.
 * - Se publican los gastos por animal y por campaña.
 *
 * Pautas de redacción:
 * - AEO: cada página y cada respuesta abre con una frase que se entiende sola (lo que un
 *   buscador o asistente de IA citaría): quién, qué, dónde. Luego amplía.
 * - SEO: palabra clave principal en el título, el H1 y la primera frase (adoptar perro o gato
 *   en Quito, hogar temporal, donar, voluntariado). Títulos de ≤ 60 caracteres sin el nombre;
 *   descripciones de 140–160.
 * - Conversión: botones que dicen lo que pasa al hacer clic, con el monto cuando aplica.
 * - Tuteo, frases cortas, sin jerga.
 */
import { site } from "./site";

const mensualMin = `$${site.montosMensuales[0]}`;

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
    resumen: `${site.nombre} es una fundación sin fines de lucro que rescata, cura y da en adopción a perros y gatos abandonados en ${site.ciudad}, Ecuador.`,
    ayuda: "Ayuda",
    hogarTemporal: "Sé hogar temporal",
    voluntariado: "Voluntariado",
    apadrina: "Apadrina",
    fundacion: "Fundación",
    nosotros: "Quiénes somos",
    contacto: "Contacto",
    privacidad: "Privacidad",
    terminos: "Términos de donación",
    ruc: "RUC en trámite",
    derechos: "Todos los derechos reservados.",
    english: "English",
  },
  banner: "Contenido provisional: todos los textos e imágenes de este sitio están pendientes de aprobación.",

  inicio: {
    metaTitulo: `Rescate y adopción de perros y gatos en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Fundación sin fines de lucro en ${site.ciudad}, Ecuador. Adopta un perro o gato rescatado sin costo, sé hogar temporal o apadrina un rescate desde ${mensualMin} al mes.`,
    eyebrow: `Fundación de rescate animal en ${site.ciudad}`,
    titulo: `Rescatamos perros y gatos en ${site.ciudad} y les buscamos familia`,
    bajada: `${site.nombre} es una fundación sin fines de lucro. Sacamos de la calle a perros y gatos abandonados, los curamos y los entregamos en adopción responsable: esterilizados, vacunados y desparasitados.`,
    ctaAdopta: "Ver animales en adopción",
    ctaDona: `Apadrina desde ${mensualMin} al mes`,
    cifrasTitulo: "Nuestro trabajo en cifras",
    cifras: [
      { valor: "[000]", etiqueta: "animales rescatados" },
      { valor: "[000]", etiqueta: "adopciones responsables" },
      { valor: "[00]", etiqueta: "hogares temporales activos" },
    ],
    comoTitulo: "¿Cómo puedes ayudar a un animal rescatado?",
    comoBajada: "Puedes adoptar, donar o recibir a un animal en tu casa por unas semanas. Elige la forma que encaje con tu tiempo y tu presupuesto.",
    formas: [
      {
        titulo: "Adopta",
        texto: "Dale un hogar definitivo a un perro o gato rescatado. Adoptar no tiene costo: lo entregamos esterilizado, vacunado y desparasitado.",
        cta: "Ver animales en adopción",
      },
      {
        titulo: "Dona o apadrina",
        texto: "Con $10 al mes cubres las vacunas y la desparasitación de un rescate. Dona una vez o cada mes, con tarjeta o transferencia.",
        cta: "Donar ahora",
      },
      {
        titulo: "Sé hogar temporal",
        texto: "Recibe a un perro o gato en tu casa mientras encuentra familia. Nosotros pagamos el alimento y el veterinario.",
        cta: "Quiero ser hogar temporal",
      },
    ],
    destacadosTitulo: "Perros y gatos que buscan familia",
    destacadosCta: "Ver todos",
    transparenciaTitulo: "¿En qué usamos tu donación?",
    transparenciaTexto:
      "En atención veterinaria, medicinas, alimento, esterilizaciones y transporte. Registramos cada gasto por animal y por campaña, y publicamos los informes para que sepas exactamente qué hiciste posible.",
    faqsTitulo: "Preguntas frecuentes sobre la fundación",
    faqsCta: "Ver todas las preguntas",
    ctaFinalTitulo: "Tu aporte mensual sostiene cada rescate",
    ctaFinalTexto: "Las emergencias veterinarias no esperan. Con una donación mensual podemos decir que sí al próximo animal que nos necesita.",
    ctaFinalBoton: "Quiero apadrinar",
  },

  adopta: {
    metaTitulo: `Adopta un perro o gato en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Perros y gatos rescatados en adopción en ${site.ciudad}, Ecuador. Adoptar no tiene costo: se entregan esterilizados, vacunados y desparasitados. Conócelos aquí.`,
    titulo: `Perros y gatos en adopción en ${site.ciudad}`,
    bajada:
      "Adoptar no tiene costo. Todos se entregan esterilizados, vacunados y desparasitados; solo pedimos un compromiso de cuidado responsable y seguimiento durante los primeros meses.",
    filtros: { todos: "Todos", perro: "Perros", gato: "Gatos" },
    vacio: "Ahora mismo no hay animales publicados en esta categoría. Vuelve pronto o síguenos en Instagram para conocer a los nuevos rescates.",
    procesoTitulo: "¿Cómo es el proceso de adopción?",
    procesoBajada: "Toma entre una y dos semanas y tiene cuatro pasos.",
    proceso: [
      "Envías la solicitud desde la ficha del animal que te interesa. Toma cinco minutos.",
      "Te escribimos por WhatsApp para una entrevista corta y resolver tus dudas.",
      "Coordinamos una visita a tu hogar, presencial o por videollamada.",
      "Firmas el compromiso de adopción, recibes a tu nuevo compañero y te acompañamos en los primeros meses.",
    ],
    faqsTitulo: "Preguntas sobre adopción",
    hogarCtaTitulo: "¿No puedes adoptar? Sé hogar temporal",
    hogarCtaTexto: "Recibe a un perro o gato por unas semanas mientras encuentra familia. Nosotros cubrimos el alimento y el veterinario.",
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
    solicitarDe: (n: string) => `Quiero adoptar a ${n}`,
    apadrinar: (n: string) => `Apadrina a ${n}`,
    apadrinarTexto: (n: string) => `¿No puedes adoptar? Con una donación mensual cubres los cuidados de ${n} hasta que encuentre familia.`,
    compartir: "Compartir por WhatsApp",
    volver: "Volver a adopciones",
    metaDescripcion: (n: string, especie: string, extra: string) =>
      `${n} es un ${especie} rescatado que busca familia en ${site.ciudad}. Se entrega vacunado y desparasitado, y adoptarlo no tiene costo. ${extra}`,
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
    metaTitulo: `Dona a perros y gatos rescatados en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Dona una vez o apadrina desde ${mensualMin} al mes. Tu aporte paga veterinario, alimento y esterilizaciones de perros y gatos rescatados en ${site.ciudad}. Cancela cuando quieras.`,
    titulo: "Dona o apadrina a un perro o gato rescatado",
    bajada:
      "Tu donación paga veterinario, alimento y esterilizaciones. Si donas cada mes, podemos planificar y decir que sí a más rescates.",
    confianza: ["Pago seguro con Payphone", "Sin permanencia: cancelas cuando quieras", "Con tarjeta o transferencia"],
    impactoTitulo: "¿Qué cubre tu donación?",
    impacto: [
      { monto: "$5", texto: "Una semana de alimento para un rescate." },
      { monto: "$10", texto: "Las vacunas y la desparasitación de un cachorro." },
      { monto: "$25", texto: "Una consulta veterinaria con exámenes básicos." },
      { monto: "$50", texto: "Una esterilización completa." },
    ],
    otrasTitulo: "Otras formas de ayudar",
    otras: [
      { titulo: "Sé hogar temporal", texto: "Abre tu casa a un rescate por unas semanas. Nosotros cubrimos el alimento y el veterinario.", cta: "Quiero ser hogar temporal" },
      { titulo: "Hazte voluntario", texto: "Ayuda con traslados, ferias de adopción, fotografía o redes sociales.", cta: "Quiero ser voluntario" },
    ],
    faqsTitulo: "Preguntas frecuentes sobre donaciones",
  },

  form: {
    frecuencia: "Frecuencia",
    mensual: "Cada mes",
    unica: "Una vez",
    monto: "Monto (USD)",
    otroMonto: "Otro monto",
    apadrinando: (n: string) => `Apadrinas a ${n}`,
    quitarAnimal: "Donar a la fundación en general",
    paso: (n: number, total: number) => `Paso ${n} de ${total}`,
    tusDatos: "Tus datos",
    cambiar: "Cambiar",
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
    donar: (resumen: string) => `Donar ${resumen}`,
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
    texto:
      "Te llegará un correo con el resumen de tu donación y te contaremos cómo avanzan los rescates que ayudas a sostener. Si donas cada mes, puedes cancelar cuando quieras escribiéndonos por correo o WhatsApp.",
    compartir: "Cuéntale a alguien",
    volver: "Volver al inicio",
  },

  faqs: {
    metaTitulo: `Preguntas sobre adopción y donaciones | ${site.nombre}`,
    metaDescripcion: `Cuánto cuesta adoptar un perro o gato en ${site.ciudad}, qué requisitos hay, cómo funciona el hogar temporal y en qué se usan las donaciones. Respuestas claras.`,
    titulo: "Preguntas frecuentes",
    bajada: "Respuestas cortas sobre adopción, donaciones, hogar temporal y voluntariado. Si no encuentras la tuya, escríbenos por WhatsApp.",
    actualizado: "Última actualización",
    grupos: [
      {
        id: "fundacion",
        titulo: "Sobre la fundación",
        preguntas: [
          {
            pregunta: `¿Qué es ${site.nombre}?`,
            respuesta: `${site.nombre} es una fundación sin fines de lucro de ${site.ciudad}, Ecuador, que rescata perros y gatos abandonados, les da atención veterinaria y los entrega en adopción responsable. Los animales viven en hogares temporales hasta encontrar familia.`,
          },
          {
            pregunta: "¿Dónde está la fundación? ¿Puedo visitar el refugio?",
            respuesta: `Trabajamos en ${site.ciudad} y sus valles. No tenemos un refugio abierto al público: cada animal vive en un hogar temporal, así que las visitas para conocerlo se coordinan por WhatsApp.`,
          },
          {
            pregunta: "¿Cómo puedo ayudar si no puedo adoptar?",
            respuesta: `Puedes apadrinar a un rescate desde ${mensualMin} al mes, ser hogar temporal, hacerte voluntario o compartir los perfiles de los animales en tus redes. Cada forma de ayuda cuenta.`,
          },
          {
            pregunta: "Encontré un perro o gato en la calle, ¿lo pueden rescatar?",
            respuesta:
              "No siempre podemos, porque dependemos de los hogares temporales y los fondos disponibles. Envíanos por WhatsApp una foto, la ubicación exacta y una descripción de su estado, y evaluamos el caso según su urgencia.",
          },
        ],
      },
      {
        id: "adopcion",
        titulo: "Adopción",
        preguntas: [
          {
            pregunta: "¿Cuánto cuesta adoptar un perro o gato?",
            respuesta:
              "Adoptar en la fundación no tiene costo. Entregamos a cada animal esterilizado, vacunado y desparasitado. Si quieres, puedes dejar una donación voluntaria para ayudar al próximo rescate.",
          },
          {
            pregunta: "¿Qué requisitos hay para adoptar?",
            respuesta: `Ser mayor de edad, vivir en ${site.ciudad} o sus valles, contar con el acuerdo de todas las personas del hogar y aceptar una visita previa y el seguimiento después de la adopción.`,
          },
          {
            pregunta: "¿Cuánto tarda el proceso de adopción?",
            respuesta:
              "Normalmente entre una y dos semanas desde que envías la solicitud: entrevista por WhatsApp, visita al hogar y firma del compromiso de adopción.",
          },
          {
            pregunta: "¿Puedo adoptar si vivo en un departamento?",
            respuesta:
              "Sí. Lo importante es que el animal encaje con tu espacio y tu rutina. Te ayudamos a elegir según su tamaño, su energía y su carácter.",
          },
          {
            pregunta: "¿Qué pasa si la adopción no funciona?",
            respuesta:
              "Escríbenos antes de tomar cualquier decisión. Te ayudamos a resolver el problema y, si no es posible, el animal vuelve con la fundación. Nunca debe regalarse ni abandonarse.",
          },
        ],
      },
      {
        id: "donaciones",
        titulo: "Donaciones",
        preguntas: [
          {
            pregunta: "¿En qué se usa mi donación?",
            respuesta:
              "En atención veterinaria, medicinas, alimento, esterilizaciones y transporte de los animales rescatados. Registramos cada gasto por animal y por campaña, y publicamos los informes.",
          },
          {
            pregunta: "¿Qué es apadrinar un animal?",
            respuesta:
              "Apadrinar es donar un monto fijo cada mes. Puedes apadrinar a un animal en particular o a la fundación en general, y cancelar cuando quieras.",
          },
          {
            pregunta: "¿Desde cuánto puedo donar?",
            respuesta: `Desde $${site.montoMinimo}. Los montos sugeridos son ${site.montosMensuales.map((m) => `$${m}`).join(", ")} al mes, o ${site.montosUnicos.map((m) => `$${m}`).join(", ")} en una donación única.`,
          },
          {
            pregunta: "¿Cómo cancelo mi donación mensual?",
            respuesta: `Escríbenos a ${site.email} o por WhatsApp y la cancelamos el mismo día. No hay permanencia mínima.`,
          },
          {
            pregunta: "¿Es seguro donar con tarjeta?",
            respuesta:
              "Sí. Los pagos los procesa Payphone, una pasarela de pagos ecuatoriana. Los datos de tu tarjeta nunca pasan por nuestros servidores.",
          },
          {
            pregunta: "¿Puedo donar por transferencia bancaria?",
            respuesta:
              "Sí. Elige «Transferencia bancaria» en el formulario de donación y te mostraremos los datos de la cuenta.",
          },
          {
            pregunta: "¿Recibo un comprobante de mi donación?",
            respuesta: "Sí, te enviamos un recibo por correo. Cuando la fundación tenga RUC también emitiremos comprobantes tributarios.",
          },
        ],
      },
      {
        id: "hogar",
        titulo: "Hogar temporal",
        preguntas: [
          {
            pregunta: "¿Qué es un hogar temporal para perros y gatos?",
            respuesta:
              "Es una casa que recibe a un animal rescatado mientras encuentra una familia definitiva. La fundación paga el alimento y la atención veterinaria; el hogar temporal le da un lugar seguro y cariño.",
          },
          {
            pregunta: "¿Cuánto tiempo dura un hogar temporal?",
            respuesta: "Entre dos semanas y tres meses, según el animal. Tú nos dices cuánto tiempo puedes y cuándo estás disponible.",
          },
          {
            pregunta: "¿Qué cubre la fundación?",
            respuesta: "Alimento, medicinas, atención veterinaria y, si hace falta, el transporte. Te acompañamos por WhatsApp durante toda la estancia.",
          },
          {
            pregunta: "¿Puedo ser hogar temporal si trabajo todo el día?",
            respuesta:
              "Depende del animal. Hay perros y gatos adultos que se adaptan bien a una rutina de oficina; los cachorros y los animales en tratamiento necesitan más tiempo. Cuéntanos tu rutina en el formulario.",
          },
          {
            pregunta: "¿Puedo adoptar al animal que acojo?",
            respuesta: "Sí. Si te encariñas, tienes prioridad para adoptarlo siguiendo el proceso de adopción normal.",
          },
        ],
      },
      {
        id: "voluntariado",
        titulo: "Voluntariado",
        preguntas: [
          {
            pregunta: "¿Cómo puedo ser voluntario en una fundación de animales en Quito?",
            respuesta:
              "Llena el formulario de voluntariado con las áreas en las que quieres ayudar y tu disponibilidad. Te escribimos por WhatsApp cuando haya una tarea que encaje contigo.",
          },
          {
            pregunta: "¿Qué hacen los voluntarios?",
            respuesta: "Traslados al veterinario o a nuevos hogares, ferias de adopción, fotografía de los animales, redes sociales y organización de eventos y rifas.",
          },
          {
            pregunta: "¿Necesito experiencia para ser voluntario?",
            respuesta: "No. Te explicamos cada tarea. Solo pedimos compromiso con los horarios que acordemos.",
          },
        ],
      },
    ],
  },

  contacto: {
    metaTitulo: `Contacto: rescate animal en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Escríbenos por WhatsApp o correo para adoptar, donar, ser hogar temporal o reportar un animal en peligro en ${site.ciudad}, Ecuador.`,
    titulo: "Contacto",
    bajada: "La forma más rápida de hablar con nosotros es por WhatsApp. Escríbenos para adoptar, donar, ser hogar temporal o reportar un animal en peligro.",
    whatsapp: "Escríbenos por WhatsApp",
    email: "Correo",
    redes: "Redes sociales",
    ubicacion: "Ubicación",
    ubicacionTexto: `[Sector], ${site.ciudad}, Ecuador. No tenemos refugio abierto al público: los animales viven en hogares temporales.`,
    horario: "Horario de respuesta",
    horarioTexto: "[Lunes a sábado, de 9:00 a 18:00.]",
    rescateTitulo: "¿Encontraste un animal en peligro?",
    rescateTexto:
      "Envíanos por WhatsApp una foto del animal, la ubicación exacta y una descripción de su estado. Evaluamos cada caso según su urgencia y nuestra capacidad. Si está herido de gravedad, llévalo a la clínica veterinaria más cercana: la atención inmediata puede salvarle la vida.",
  },

  hogar: {
    metaTitulo: `Hogar temporal para perros y gatos en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Recibe en tu casa a un perro o gato rescatado mientras encuentra familia. La fundación paga alimento y veterinario; tú le das un lugar seguro. Postula aquí.`,
    titulo: `Sé hogar temporal de un perro o gato en ${site.ciudad}`,
    bajada:
      "Un hogar temporal recibe en casa a un animal rescatado mientras encuentra familia. Nosotros pagamos el alimento y el veterinario; tú le das un lugar seguro durante unas semanas.",
    queTitulo: "¿Qué cubre la fundación y qué necesitas tú?",
    que: [
      "Pagamos alimento, medicinas y atención veterinaria.",
      "Te acompañamos por WhatsApp durante toda la estancia.",
      "Tú decides cuánto tiempo: de dos semanas a tres meses.",
      "Necesitas un espacio seguro y tiempo para su cuidado diario.",
    ],
    formTitulo: "Postula como hogar temporal",
    formBajada: "Toma tres minutos. Te escribimos por WhatsApp para conocerte.",
    faqsTitulo: "Preguntas sobre hogar temporal",
  },

  voluntariado: {
    metaTitulo: `Voluntariado con animales en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Hazte voluntario en una fundación de rescate animal en ${site.ciudad}: traslados, ferias de adopción, fotografía, redes sociales y eventos. No necesitas experiencia.`,
    titulo: `Voluntariado con perros y gatos rescatados en ${site.ciudad}`,
    bajada:
      "Hay muchas formas de ayudar además de adoptar o donar. Cuéntanos en qué quieres sumarte y cuánto tiempo tienes; te escribimos cuando haya una tarea para ti.",
    areasTitulo: "¿En qué puedes ayudar?",
    areas: [
      { h: "Traslados", p: "Llevar a los animales al veterinario o a su nuevo hogar." },
      { h: "Ferias de adopción", p: "Acompañar a los animales y conversar con posibles familias." },
      { h: "Fotografía", p: "Buenas fotos multiplican las solicitudes de adopción." },
      { h: "Redes sociales", p: "Escribir, diseñar y difundir los perfiles de los rescates." },
      { h: "Eventos y rifas", p: "Organizar actividades que financian los rescates." },
    ],
    formTitulo: "Quiero ser voluntario",
    formBajada: "Toma dos minutos. No necesitas experiencia.",
    faqsTitulo: "Preguntas sobre voluntariado",
  },

  nosotros: {
    metaTitulo: `Quiénes somos: rescate animal en ${site.ciudad} | ${site.nombre}`,
    metaDescripcion: `Conoce a ${site.nombre}, fundación sin fines de lucro que rescata perros y gatos en ${site.ciudad} desde ${site.fundadaEn}: cómo trabajamos, equipo y transparencia.`,
    titulo: "Quiénes somos",
    bajada: `${site.nombre} es una fundación sin fines de lucro que rescata, cura y da en adopción a perros y gatos abandonados en ${site.ciudad}, Ecuador, desde ${site.fundadaEn}.`,
    cuerpo: [
      { h: "Nuestra historia", p: "[Cómo nació la fundación, quién la fundó y por qué.]" },
      { h: "Misión", p: `[Borrador:] Que ningún perro o gato rescatado en ${site.ciudad} se quede sin atención veterinaria ni sin la oportunidad de una familia responsable.` },
      {
        h: "¿Cómo trabajamos?",
        p: "Rescatamos animales en situación de calle o maltrato, los llevamos al veterinario y los esterilizamos. Mientras se recuperan viven en hogares temporales. Cuando están listos, les buscamos una familia con un proceso de adopción responsable y hacemos seguimiento después.",
      },
      { h: "Equipo", p: "[Nombres y roles del equipo y de los socios fundadores.]" },
      {
        h: "Transparencia",
        p: "La fundación está tramitando su personería jurídica. Registramos cada ingreso y gasto por animal y por campaña, y publicaremos informes periódicos en este sitio. [Agregar RUC y enlace a los informes cuando existan.]",
      },
    ],
  },

  formularios: {
    nombre: "Nombre completo",
    whatsapp: "WhatsApp",
    email: "Correo (opcional)",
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
    capacidad: "¿Cuántos a la vez?",
    areas: "¿En qué te gustaría ayudar?",
    areasOpciones: ["Traslados", "Ferias de adopción", "Fotografía", "Redes sociales", "Eventos y rifas", "Otro"],
    disponibilidad: "¿Cuándo tienes tiempo?",
    disponibilidadEjemplo: "Ej.: sábados por la mañana",
    mensaje: "Cuéntanos algo más (opcional)",
    porQue: "¿Por qué quieres adoptar a este animal?",
    otrosEnCasa: "¿Quiénes viven en tu casa? ¿Hay otros animales?",
    consentimiento: "Acepto que me contacten por WhatsApp sobre esta solicitud.",
    enviar: {
      hogar_temporal: "Quiero ser hogar temporal",
      voluntariado: "Quiero ser voluntario",
      adopcion: "Enviar solicitud de adopción",
    },
    enviando: "Enviando…",
    privacidad: "Solo usamos tus datos para responder a esta solicitud.",
    exito: "¡Gracias! Recibimos tu información y te escribiremos por WhatsApp en los próximos días.",
    demo: "Modo de prueba: aún no hay base de datos conectada, así que este formulario no se guardó.",
    error: "No pudimos enviar el formulario. Intenta de nuevo o escríbenos por WhatsApp.",
    solicitudTitulo: (n: string) => `Solicitud de adopción: ${n}`,
    solicitudBajada: "Cuéntanos un poco de ti. Te escribimos por WhatsApp para coordinar una entrevista corta.",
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

/** Preguntas frecuentes de un grupo (para reutilizarlas en otras páginas con su JSON-LD). */
export function faqsDe(id: (typeof es.faqs.grupos)[number]["id"]) {
  return es.faqs.grupos.find((g) => g.id === id)!.preguntas;
}
