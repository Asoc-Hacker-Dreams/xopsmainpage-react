// X-Ops Dubai 2027 — datos públicos del anuncio (pedido de Antonio, 1-dic-2026).
//
// REGLA: no se inventa la fecha. Antonio fija la ventana («late November 2027»)
// y la fecha EXACTA sigue pendiente: hasta que la confirme, la web solo publica
// la ventana y lo dice así (dateNote). Cuando haya fecha exacta hay que rellenar
// aquí `exactDate` y activar el structuredData del Event en Dubai2027Page.
export const dubai2027 = {
  edition: 'dubai-2027',
  // Ventana publicable (Antonio, 1-dic-2026): finales de noviembre de 2027.
  dates: {
    en: 'Late November 2027',
    es: 'Finales de noviembre de 2027',
  },
  dateNote: {
    en: 'Exact date to be announced',
    es: 'Fecha exacta por anunciar',
  },
  // null hasta que Antonio confirme el día concreto. NUNCA publicar un día
  // aproximado como si fuera definitivo.
  exactDate: null,
  city: 'Dubai',
  country: 'United Arab Emirates',
  countryLabel: {
    en: 'Dubai, UAE',
    es: 'Dubái, EAU',
  },
  // CTA del CFP: solo se pinta cuando Sessionize 2027 esté abierto.
  // El circuito de apertura vive en la tarjeta kanban t_cace0f3e; mientras
  // `open` sea false la sección no se renderiza (no se promete un CFP muerto).
  cfp: {
    open: false,
    // Rellenar cuando exista la página de Sessionize 2027 (ahora no existe).
    url: null,
    label: {
      en: 'Open the Call for Papers',
      es: 'Abrir la convocatoria de ponentes',
    },
  },
  // Dossier de patrocinio 2027 (textos EN/ES de la tarjeta t_7822b82e).
  dossier: {
    en: '/dossier/X-Ops-Sponsorship-Dossier-2027-Dubai-EN.pdf',
    es: '/dossier/X-Ops-Sponsorship-Dossier-2027-Dubai-ES.pdf',
  },
  // Newsletter: la web todavía no tiene backend público de suscripción
  // (listmonk está solo en la tailnet). Hasta exponerlo, el formulario abre un
  // correo predirigido a info@ con el email tecleado, así ningún alta se pierde.
  newsletter: {
    to: 'info@xopsconference.com',
  },
};
