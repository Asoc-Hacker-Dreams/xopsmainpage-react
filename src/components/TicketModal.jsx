import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Modal,
  Container,
  Row,
  Col,
  Card,
  Button,
  Spinner,
  Alert,
  Form,
} from 'react-bootstrap';
import { BsCheckCircleFill, BsXCircle, BsStar, BsCalendar3, BsGeoAlt, BsArrowLeft } from 'react-icons/bs';
import { useTranslation } from 'react-i18next';
import { triskelGateClient } from '../adapters/triskelgate/client';
import {
  classifyDiscountFailure,
  discountFailureMessageKey,
  discountResponseFailure,
} from '../adapters/triskelgate/discountErrors';
import CountdownTimer from './CountdownTimer';
import { cityEvents, getCityFromHostname } from '../data/cityEvents';
import { editionFromEvent, legalVersionForEdition } from '../legal/identity';
import { useConsent, CONSENT_POLICY_VERSION } from '../contexts/ConsentContext';
import { buildAttributionForCheckout, captureAttribution } from '../analytics/attribution';
import { ticketGa4Item, trackGa4Event, trackBeginCheckout, trackCheckoutRedirect } from '../analytics/ga4';
import scriptManager from '../services/scriptManager';
import { rememberCheckoutDeparture } from '../analytics/checkoutJourney';
import { resolveCheckoutOutcome } from '../adapters/triskelgate/checkoutOutcome';

// TG-48: pedido gratuito completado. La confirmación se pinta antes de navegar a la
// página de éxito: navegar al instante no deja al usuario ver el mensaje. 1500 ms
// es tiempo de sobra para leerlo y para que el navegador pinte el frame.
const FREE_REDIRECT_DELAY_MS = 1500;
// TG-48 ronda 4: un pedido es gratuito cuando su importe final es 0 (vista previa o cotización
// del cupón). Un cupón parcial o la ausencia de cupón no es gratuito.
const isFreeAmount = (discount) => discount?.finalAmount === 0;

const CONFIG_ORGANIZER_ID = import.meta.env.VITE_TRISKELL_ORGANIZER_ID
  ? Number(import.meta.env.VITE_TRISKELL_ORGANIZER_ID)
  : null;

// Estilo por PRODUCTO canónico, no por el string del nombre.
//
// Antes esto era `TIER_STYLE` indexado por `name.toLowerCase()` con claves
// `standard` / `business` / `vip`. Las dos primeras NO EXISTEN en los datos
// reales (los tipos se llaman "Super Early Adopter", "Daily Ticket",
// "Summit"...), así que todo caía al fallback salvo VIP: el estilo dependía
// de que alguien no renombrara una entrada.
//
// Ahora se indexa por `productCode` (CONFERENCE | VIP | SUMMIT), que es el
// contrato que expone la API (migración 0007/0008).
const PRODUCT_STYLE = {
  CONFERENCE: { badge: null,      ctaVariant: 'outline-primary', highlighted: false },
  VIP:        { badge: 'PREMIUM', ctaVariant: 'warning',         highlighted: false },
  SUMMIT:     { badge: 'FULL X-OPS EXPERIENCE', ctaVariant: 'primary', highlighted: true },
};
const getProductStyle = (tt) =>
  PRODUCT_STYLE[tt?.productCode] ?? PRODUCT_STYLE.CONFERENCE;

// Entitlements que puede tener una entrada, en el orden en que se muestran.
// La fuente de verdad es `ticketType.entitlements` que devuelve la API; esto
// sólo fija el orden y la etiqueta i18n de cada uno.
const ENTITLEMENT_LABELS = [
  { code: 'CONF_D1', i18nKey: 'ticketModal.entitlements.confDay1' },
  { code: 'CONF_D2', i18nKey: 'ticketModal.entitlements.confDay2' },
  { code: 'SUMMIT',  i18nKey: 'ticketModal.entitlements.summit' },
  { code: 'DINNER',  i18nKey: 'ticketModal.entitlements.dinner' },
];

// Guard against date-only strings (e.g. "2026-09-01") which parse as UTC
// midnight. End dates without a time component get T23:59:59Z so the sale
// stays open for the whole day.
const toDate = (s, endOfDay = false) => {
  if (!s) return null;
  return new Date(s.includes('T') ? s : s + (endOfDay ? 'T23:59:59.000Z' : 'T00:00:00.000Z'));
};

// A tier is only purchasable inside its [saleStartDate, saleEndDate] window.
// Without this the modal rendered an enabled "Reservar" button for tiers whose
// sale had not opened yet (both cities open 2026-09-01), and checkout would
// only fail later at Stripe.
const isSaleActive = (tt) => {
  const now = new Date();
  const start = toDate(tt.saleStartDate);
  const end = toDate(tt.saleEndDate, true);
  if (start && now < start) return false;
  if (end && now > end) return false;
  return true;
};

const formatSaleDate = (dateStr, locale) => {
  const d = toDate(dateStr);
  if (!d) return null;
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
};

// Qué incluye y qué NO incluye una entrada, derivado de sus entitlements
// reales. Sustituye al antiguo `EXCLUDED_FEATURES`, que era un placeholder
// hardcodeado —su propio comentario lo admitía— y que además afirmaba que
// Summit no incluía la speakers dinner, cuando sí la incluye.
//
// Ahora TriskelGate expone `entitlements` por tipo de entrada (migración
// 0007/0008), así que inclusiones y exclusiones se calculan del dato.
// Jornada única de Dubái (lunes 30-nov-2026): todas las etiquetas nombran ese
// mismo día, sin una segunda fecha. SUMMIT se etiqueta como "sesiones de
// liderazgo" (es lo que da la entrada, no un evento aparte). CONF_D2 no tiene
// fila: no existe un "día 2" en Dubái, y si una entrada antigua lo tuviera
// concedido, no se muestra. Madrid (aplazado) conserva sus etiquetas.
const DUBAI_ENTITLEMENT_LABELS = [
  { code: 'SUMMIT',  i18nKey: 'ticketModal.entitlementsDubai.summit' },
  { code: 'CONF_D1', i18nKey: 'ticketModal.entitlementsDubai.conference' },
  { code: 'DINNER',  i18nKey: 'ticketModal.entitlements.dinner' },
];

const getEntitlementBreakdown = (tt, edition = null) => {
  const granted = Array.isArray(tt?.entitlements) ? tt.entitlements : [];
  const labels = edition === 'dubai' ? DUBAI_ENTITLEMENT_LABELS : ENTITLEMENT_LABELS;
  return labels
    .filter(({ code, onlyIfGranted }) => !onlyIfGranted || granted.includes(code))
    .map(({ code, i18nKey }) => ({
      code,
      i18nKey,
      included: granted.includes(code),
    }));
};

// Idioma en el que TriskelGate almacena `ticket_types.description`.
// Sólo hay una versión del texto en base de datos (migración 0011).
const DB_DESCRIPTION_LANG = 'es';

/**
 * Descripción de una entrada en el idioma del usuario.
 *
 * `ticket_types.description` existe ÚNICAMENTE en español, así que usarla tal
 * cual dejaba el copy sin traducir para el resto de idiomas — visible en la QA
 * visual: el desglose salía en inglés y la descripción seguía en castellano.
 *
 *   - Dubái (cualquier idioma) -> SIEMPRE el texto i18n del `tierCode`. La BD
 *                        todavía describe la edición de dos días (martes 1 de
 *                        diciembre) y no hay columna traducida; cambiarla en
 *                        la BD exigiría un despliegue, así que se ignora desde
 *                        el frontend.
 *   - Madrid, idioma español -> la descripción de la BD (la fuente de verdad).
 *   - Madrid, otro idioma    -> el texto i18n del `tierCode`.
 *
 * Los textos i18n se mantienen alineados con la matriz de producto: si cambia
 * un producto hay que tocar la migración Y `tierDescriptions(Dubai)`. Es el coste
 * de no tener la columna traducida en base de datos.
 */
const getTicketDescription = (tt, t, language, edition = null) => {
  const isSpanish = (language || '').toLowerCase().startsWith(DB_DESCRIPTION_LANG);
  // Dubái tiene su propio copy de jornada única; el genérico describe la
  // Conference de dos días de Madrid.
  const baseKey = TIER_DESCRIPTION_KEY[tt?.tierCode];
  // Dubái usa una clave propia nombrada como la entrada (no "daily").
  const DUBAI_DESC_KEY = { DAILY: 'ticketModal.tierDescriptionsDubai.general' };
  const descKey = edition === 'dubai'
    ? (DUBAI_DESC_KEY[tt?.tierCode] || (baseKey ? baseKey.replace('ticketModal.tierDescriptions.', 'ticketModal.tierDescriptionsDubai.') : null))
    : baseKey;

  if (edition === 'dubai') return descKey ? t(descKey) : null;
  if (isSpanish) return tt?.description || (descKey ? t(descKey) : null);

  // Si el tier no está en el mapa (producto nuevo sin traducir todavía), se
  // devuelve la descripción de la BD: es preferible mostrarla en español que
  // dejar la tarjeta sin describir.
  return descKey ? t(descKey) : tt?.description || null;
};

// Un evento sólo se lista si es una edición pública de X-Ops identificable por
// name+slug+location: hoy Dubái (Madrid está aplazado y no se lista).
//
// No basta con excluir Madrid: un evento de prueba (p. ej. "X-Ops TEST - QA
// privado (no comprar)", que la API devuelve como `active`) no menciona ninguna
// edición y pasaba el filtro antiguo `edition !== 'madrid'`. Por eso es una
// lista blanca (edición identificada) más una lista negra de marcadores de
// prueba, por si la API añade un evento de prueba que sí nombre Dubái.
// Límites explícitos y no `\b`: en JS `\w` incluye `_`, así que `\b` NO separa
// después de un guion bajo y un evento de pruebas como 'xops_dubai_qa' se colaba en el
// modal. Igual que en XOPS_IDENTITY, el límite es [a-z0-9] a ambos lados.
const TEST_EVENT_MARKERS = /(?<![a-z0-9])(qa|test|privado|no comprar|sandbox|prueba)(?![a-z0-9])/i;
// Identidad X-Ops exigida en nombre o slug (no en la ubicación): un partner o venue
// celebrado en Dubái no es una edición X-Ops aunque la ciudad coincida.
// El token admite guion, guion bajo y espacio ("x-ops", "x_ops", "xops") y exige que
// NO esté pegado a otra palabra: "XopsPartner" no es identidad X-Ops, pero
// "xops_dubai_2026" sí lo es (en JS `\w` incluye `_`, así que `\b` NO separaría
// después de un guion bajo: por eso el límite es explícito, no `\b`).
const XOPS_IDENTITY = /(?<![a-z0-9])x[\s_-]?ops(?![a-z0-9])/i;
const isPublicXopsEvent = (e) => {
  if (e?.status !== 'active') return false;
  const evidence = [e.name, e.slug, e.location, e.city].filter(Boolean).join(' ');
  if (TEST_EVENT_MARKERS.test(evidence)) return false;
  if (!XOPS_IDENTITY.test([e.name, e.slug].filter(Boolean).join(' '))) return false;
  return editionFromEvent(e, '') === 'dubai';
};

// Jornada única (Dubái, lunes 30-nov): Summit y Conference son el mismo día, así
// que la tarjeta Summit no se pinta. Es un filtro de PRESENTACIÓN: el tipo sigue
// activo en TriskelGate y sus titulares (ya vendido) entran el 30-nov igual; no
// se desactiva ni se borra nada en la API ni en la base de datos.
// Madrid no se toca (no lista eventos, ver isPublicXopsEvent).
const isHiddenInEdition = (tt, edition) =>
  edition === 'dubai' && (tt?.tierCode === 'SUMMIT' || tt?.productCode === 'SUMMIT');

// Orden de producto en Dubái: Daily → Last Minute → VIP, y los early adopters
// (ya agotados o cerrados) al final. Se decide por `tierCode` y no por
// `displayOrder` ni por el orden de llegada de la API, que no ordena nada hoy.
// Un tierCode desconocido cae justo antes de los early adopters, para que estos
// sigan siendo siempre los últimos.
const DUBAI_TIER_RANK = { DAILY: 0, LAST_MINUTE: 1, VIP: 2, EARLY: 4, SUPER_EARLY: 5 };
const DUBAI_UNKNOWN_TIER_RANK = 3;
const dubaiTierRank = (tt) => DUBAI_TIER_RANK[tt?.tierCode] ?? DUBAI_UNKNOWN_TIER_RANK;
// Array.prototype.sort es estable: entradas con el mismo rango conservan su orden.
const sortTicketTypesForEdition = (types, edition) =>
  edition === 'dubai' ? [...types].sort((a, b) => dubaiTierRank(a) - dubaiTierRank(b)) : types;

/** Resolves the countdown target date the same way App.jsx resolves the active city
 *  (getCityFromHostname(window.location.hostname)). Falls back to the closer of the
 *  two known event dates when the hostname doesn't map to a single city (e.g. root domain). */
const isUpcomingEdition = (city) => {
  if (!city?.startDate) return false;
  const excluded = ['postponed', 'held', 'completed', 'past', 'celebrated', 'archived'];
  if (excluded.includes(city.status)) return false;
  return new Date(city.startDate).getTime() > Date.now();
};

const getCountdownTargetDate = () => {
  const hostnameCity = getCityFromHostname(window.location.hostname);
  if (hostnameCity && isUpcomingEdition(cityEvents[hostnameCity])) {
    return new Date(cityEvents[hostnameCity].startDate);
  }
  const upcoming = Object.values(cityEvents)
    .filter(isUpcomingEdition)
    .map((c) => new Date(c.startDate))
    .sort((a, b) => a - b);
  return upcoming[0] || null;
};

const formatDate = (iso, locale = 'es') => {
  if (!iso) return '';
  // Map i18n.lang to a BCP-47 locale for Number/DateFormat. English falls back to
  // en-GB so the "30 November 2026" style matches the rest of the site.
  const intlLocale = locale?.startsWith('en') ? 'en-GB' : 'es-ES';
  return new Date(iso).toLocaleDateString(intlLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatPrice = (amount, currency = 'EUR', locale = 'es') => {
  const intlLocale = locale?.startsWith('en') ? 'en-GB' : 'es-ES';
  // Madrid uses EUR (€), Dubai uses AED (AED / د.إ). Intl.NumberFormat picks
  // the right symbol and number grouping for the locale.
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
};

// Tier name → i18n key. The API stores tier names in English (e.g. "Super Early
// Adopter", "Daily Ticket") regardless of UI locale, so we map on the canonical
// English name instead of the localized label.
// Descripción traducida por TIER canónico, no por el nombre en minúsculas.
//
// Antes se indexaba por `name.toLowerCase()`, así que renombrar una entrada en
// el panel de administración dejaba de traducirla sin previo aviso. `tierCode`
// lo expone la API (migración 0007/0008) y no depende del texto visible.
const TIER_DESCRIPTION_KEY = {
  SUPER_EARLY: 'ticketModal.tierDescriptions.superEarly',
  EARLY:       'ticketModal.tierDescriptions.early',
  DAILY:       'ticketModal.tierDescriptions.daily',
  LAST_MINUTE: 'ticketModal.tierDescriptions.lastMinute',
  SUMMIT:      'ticketModal.tierDescriptions.summit',
  VIP:         'ticketModal.tierDescriptions.vip',
};

const MODAL_HEADER = { background: '#1a1a2e', borderBottom: '2px solid #00BCD4' };
const MODAL_BODY   = { background: '#0f0f1a', color: '#e0e0e0' };
const MODAL_FOOTER = { background: '#1a1a2e', borderTop: '1px solid #2a2a4a' };
const INPUT_STYLE  = { background: '#1e1e3a', border: '1px solid #2a2a4a', color: '#f8fafc' };

/**
 * @param {boolean} props.show        el modal esta abierto
 * @param {Function} props.onHide     cerrar
 * @param {boolean} [props.allowIndividualCheckout]
 *        true cuando el checkout se abre para una persona concreta a la que el
 *        equipo ya le ha enviado un enlace de pago individual. En Dubai el CTA
 *        publico NO abre el checkout (el evento es cerrado y por invitacion):
 *        lleva al formulario de solicitud. El checkout sigue vivo para los
 *        enlaces individuales, que es por donde se paga de verdad.
 *        Por defecto false: via publica, sin checkout.
 */
const TicketModal = ({ show, onHide, allowIndividualCheckout = false }) => {
  const { t, i18n } = useTranslation();
  const { consent, hasInteracted } = useConsent();
  const analyticsOptIn = hasInteracted && consent.analytics === true;

  const [events, setEvents]             = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadError, setLoadError]       = useState(null);
  const [loaded, setLoaded]             = useState(false);

  const [step, setStep]                 = useState('select'); // 'select' | 'checkout'
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedTT, setSelectedTT]     = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [discountPreview, setDiscountPreview] = useState(null);
  const [discountError, setDiscountError] = useState(null);
  const [validatingDiscount, setValidatingDiscount] = useState(false);
  const discountValidationNonce = useRef(0);
  const [formError, setFormError]       = useState(null);
  // TG-48: tras un pedido gratuito completado. 'redirecting' = confirmación visible y
  // navegación diferida en curso. 'unconfirmed' = completado sin URL de confianza:
  // confirmación + aviso, sin navegar.
  const [freeOutcome, setFreeOutcome] = useState(null);
  // TG-48 ronda 3: hay un pedido gratuito completado en este modal (con o sin URL de
  // confianza). Cerrar y reabrir el modal no lo libera; recargar la página sí.
  // Ronda 4: el bloqueo sólo aplica al envío que volvería a ser gratuito (ver freeOrderBlocked).
  const [freeOrderLocked, setFreeOrderLocked] = useState(false);
  // TG-48 ronda 4: el envío que se haría es gratuito sólo si hay cupón, la vista previa
  // corresponde a ese mismo código y su importe final es 0. Sin cupón, o con cupón parcial,
  // es una compra de pago y no se bloquea.
  const couponCode = discountCode.trim().toUpperCase();
  const submitWouldBeFree = Boolean(couponCode) && discountPreview?.code === couponCode && isFreeAmount(discountPreview);
  const freeOrderBlocked = freeOrderLocked && submitWouldBeFree;
  // Temporizador de la navegación gratuita y número de intento. Cerrar, desmontar o
  // empezar otro intento invalida lo pendiente: el temporizador se cancela y una
  // respuesta que llegue tarde ya no programa navegación.
  const freeRedirectTimerRef = useRef(null);
  const checkoutAttemptRef = useRef(0);
  const cancelPendingFreeRedirect = useCallback(() => {
    checkoutAttemptRef.current += 1;
    clearTimeout(freeRedirectTimerRef.current);
    freeRedirectTimerRef.current = null;
  }, []);
  useEffect(() => cancelPendingFreeRedirect, [cancelPendingFreeRedirect]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [purchasing, setPurchasing]     = useState(false);

  const countdownTargetDate = useMemo(() => getCountdownTargetDate(), []);
  const trackedCheckoutRef = useRef(null);
  const checkoutEdition = editionFromEvent(selectedEvent, typeof window !== 'undefined' ? window.location.hostname : '') || 'madrid';

  // A beginning checkout can be counted after a user opts into analytics
  // while already viewing this step. Do not read buyer name/email into GA4.
  useEffect(() => {
    if (!show || step !== 'checkout') {
      trackedCheckoutRef.current = null;
      return;
    }
    if (!selectedEvent || !selectedTT || !analyticsOptIn) return;
    const key = String(selectedEvent.id) + ':' + String(selectedTT.id);
    if (trackedCheckoutRef.current === key) return;
    if (trackBeginCheckout(selectedEvent, selectedTT, checkoutEdition)) {
      trackedCheckoutRef.current = key;
    }
  }, [show, step, selectedEvent, selectedTT, analyticsOptIn, checkoutEdition]);

  useEffect(() => {
    if (!show || !loaded || step !== 'select' || !analyticsOptIn) return;
    for (const event of events) {
      const items = (event.ticketTypes || []).map(ticket => ticketGa4Item(event, ticket))
        .filter(Boolean).slice(0, 50);
      if (!items.length) continue;
      trackGa4Event('view_item_list', {
        item_list_name: 'X-Ops tickets',
        items,
        xops_edition: editionFromEvent(event, window.location.hostname) || 'madrid',
      });
    }
  }, [show, loaded, step, events, analyticsOptIn]);

  useEffect(() => {
    if (!show || loaded) return;

    let cancelled = false;
    setLoadingEvents(true);
    setLoadError(null);

    const load = async () => {
      try {
        const evList = await triskelGateClient.listEvents();
        if (cancelled) return;

        const active = evList.filter(
          (e) =>
            isPublicXopsEvent(e) &&
            (
              CONFIG_ORGANIZER_ID === null ||
              e.organizerId == null || // event without organizer matches any configured organizer
              Number(e.organizerId) === CONFIG_ORGANIZER_ID
            ),
        );

        // Madrid (19 nov) antes que Dubai (30 nov): orden cronológico estable.
        const sorted = [...active].sort(
          (a, b) => new Date(a.startDate ?? 0) - new Date(b.startDate ?? 0),
        );

        const withTT = await Promise.all(
          sorted.map(async (ev) => {
            try {
              const types = await triskelGateClient.listTicketTypes(ev.id);
              const edition = editionFromEvent(ev, '');
              return {
                ...ev,
                ticketTypes: Array.isArray(types)
                  ? sortTicketTypesForEdition(
                      types.filter((t) => t.isActive !== false && !isHiddenInEdition(t, edition)),
                      edition,
                    )
                  : [],
              };
            } catch {
              return { ...ev, ticketTypes: [] };
            }
          }),
        );

        if (!cancelled) {
          setEvents(withTT);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoadError(t('ticketModal.noEvents'));
      } finally {
        if (!cancelled) setLoadingEvents(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [show, loaded, t]);

  // `fromIndividualLink` = true cuando el checkout se abre desde un enlace de
  // pago individual (el que el equipo manda a quien aceptó la solicitud),
  // no desde el CTA público de la web. En Dubái el CTA público NO abre el
  // checkout: el evento es cerrado y no hay venta abierta. El checkout
  // sigue existiendo para los enlaces individuales, que es por donde se
  // paga de verdad.
  const openCheckout = (event, ticketType, { fromIndividualLink = false } = {}) => {
    const item = ticketGa4Item(event, ticketType);
    if (item) trackGa4Event('select_item', {
      item_list_name: 'X-Ops tickets', items: [item],
      xops_edition: editionFromEvent(event, window.location.hostname) || 'madrid',
    });

    // Dubái: el evento es CERRADO y por invitación. No hay checkout abierto
    // (quien paga lo hace con el enlace individual) y el formulario de
    // solicitud se retiró con el cierre de 2026: el CTA público lleva al
    // anuncio de Dubái 2027 en vez de servir un formulario muerto. Abrir
    // Stripe aquí convertiría el evento en una venta pública, que es justo lo
    // que se quiere evitar (y lo que la DET trata como ticketed con permiso).
    // Se mide igual el 'select_item' de GA4 antes de salir, para no perder la
    // métrica de interés.
    if (!fromIndividualLink && !allowIndividualCheckout
        && editionFromEvent(event, '') === 'dubai') {
      window.location.assign('/dubai');
      return;
    }
    discountValidationNonce.current += 1;
    setValidatingDiscount(false);
    setSelectedEvent(event);
    setSelectedTT(ticketType);
    setCustomerName('');
    setCustomerEmail('');
    setDiscountCode('');
    setDiscountPreview(null);
    setDiscountError(null);
    setFormError(null);
    setFreeOutcome(null);
    setAcceptedTerms(false);
    setStep('checkout');
  };

  const backToSelect = () => {
    discountValidationNonce.current += 1;
    setValidatingDiscount(false);
    setStep('select');
    setFormError(null);
  };

  // Muestra la causa real del fallo (rate limit, venta cerrada, código no
  // válido o no se pudo comprobar). Nunca usa "código no válido" para un 429,
  // una venta cerrada ni un fallo de red / 5xx.
  const showDiscountFailure = (reason) => {
    setDiscountPreview(null);
    setDiscountError(t(discountFailureMessageKey(reason)));
    return null;
  };

  const applyDiscount = async () => {
    const code = discountCode.trim().toUpperCase();
    if (!code || !selectedEvent || !selectedTT) return null;
    const nonce = ++discountValidationNonce.current;
    const targetTicket = Number(selectedTT.id);
    setValidatingDiscount(true);
    setDiscountError(null);
    try {
      const result = await triskelGateClient.validateDiscount({
        code,
        eventId: selectedEvent.id,
        ticketTypeId: selectedTT.id,
        quantity: 1,
      });
      if (nonce !== discountValidationNonce.current) return null;
      // success:false es un rechazo del cupón (por su código); success:true sin un
      // discount que encaje con lo pedido es una respuesta malformada → "no se pudo comprobar".
      const failure = discountResponseFailure(result, { code, ticketTypeId: targetTicket, quantity: 1 });
      if (failure) return showDiscountFailure(failure);
      setDiscountPreview(result.discount);
      return result.discount;
    } catch (error) {
      if (nonce !== discountValidationNonce.current) return null;
      // TriskelGateApiError: status (429, 400…) y body (string JSON) del backend.
      return showDiscountFailure(classifyDiscountFailure({ status: error?.status, body: error?.body }));
    } finally {
      if (nonce === discountValidationNonce.current) setValidatingDiscount(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // TG-48 ronda 4: ya hay un pedido gratuito completado y este envío volvería a serlo: no reenviar.
    if (freeOrderBlocked) return;
    cancelPendingFreeRedirect();
    const attempt = checkoutAttemptRef.current;
    if (editionFromEvent(selectedEvent, '') === 'madrid') {
      setFormError(t('announcement.salesSuspended'));
      return;
    }
    const name  = customerName.trim();
    const email = customerEmail.trim();

    if (!name)  { setFormError(t('ticketModal.checkout.errors.nameRequired')); return; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError(t('ticketModal.checkout.errors.emailInvalid'));
      return;
    }

    if (!acceptedTerms) { setFormError(t('ticketModal.checkout.errors.termsRequired')); return; }
    setPurchasing(true);
    // TG-48: true en el camino gratuito a propósito (la confirmación queda en pantalla y el
    // envío sigue ocupado, no es un bug). Lo que impide reenviar tras cerrar es freeOrderBlocked.
    let keepBusy = false;
    setFormError(null);

    try {
      // Preview is informational; backend revalidates in the order
      // transaction. Never submit a raw unvalidated code as if priced.
      const code = discountCode.trim().toUpperCase();
      if (code && discountPreview?.code !== code) {
        const quote = await applyDiscount();
        if (!quote) return;
        // TG-48 ronda 4: cupón sin vista previa que resulta gratuito con un pedido gratuito ya
        // completado: no enviar. applyDiscount deja la cotización gratuita y el bloqueo se muestra.
        if (freeOrderLocked && isFreeAmount(quote)) return;
      }

      const attributionEnabled = import.meta.env.VITE_TRISKELL_ATTRIBUTION_ENABLED === 'true';
      const attribution = analyticsOptIn
        ? (captureAttribution(window.location.search, true), buildAttributionForCheckout())
        : null;
      const gaIdentifiers = attributionEnabled && attribution && analyticsOptIn
        ? await scriptManager.getIdentifiers() : {};

      const data = await triskelGateClient.createCheckout({
        eventId:       selectedEvent.id,
        ticketTypeId:  selectedTT.id,
        quantity:      1,
        ...(discountCode.trim() ? { discountCode: discountCode.trim().toUpperCase() } : {}),
        customerEmail: email,
        customerName:  name,
        successUrl: `${window.location.origin}/tickets/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl:  `${window.location.origin}/checkout/cancel`,
        ...(attributionEnabled && attribution ? {
          attribution: {
            ...attribution,
            ...gaIdentifiers,
            analyticsConsentVersion: CONSENT_POLICY_VERSION,
          },
        } : {}),
        // Optional until TriskelGate validates + persists this versioned evidence.
        ...(import.meta.env.VITE_TRISKELL_LEGAL_METADATA_ENABLED === 'true' ? {
          legalAcceptance: {
            accepted: true,
            edition: checkoutEdition,
            legalVersion: legalVersionForEdition(checkoutEdition),
            acceptedAtClient: new Date().toISOString(),
            locale: i18n.language,
          },
        } : {}),
      });

      // TG-48: la pregunta es "¿la compra se completó?". Un pedido gratuito
      // (mode 'free') ya tiene ticket y email; su sessionUrl es nuestra
      // successUrl, no Stripe. La URL se valida por host (ver checkoutOutcome.ts).
      const outcome = resolveCheckoutOutcome(data, window.location.origin);
      if (!outcome.ok) {
        if (outcome.code === 'free_confirmation_unavailable') {
          // Compra completada sin URL de confianza: confirmación + aviso, sin navegar.
          // Se bloquea el envío: reenviar crearía otro pedido.
          keepBusy = true;
          setFreeOrderLocked(true);
          setFreeOutcome('unconfirmed');
          return;
        }
        throw new Error(outcome.message || t('ticketModal.checkout.errors.networkError'));
      }

      if (outcome.mode === 'free') {
        // Éxito: no es un intento de pago, así que no se marca salida a Stripe.
        // Se bloquea el botón: reenviar crearía otro pedido durante la espera.
        keepBusy = true;
        setFreeOrderLocked(true);
        setFreeOutcome('redirecting');
        // Si el modal se cerró mientras esperábamos la respuesta, el pedido queda registrado
        // pero no se programa ninguna navegación.
        if (attempt !== checkoutAttemptRef.current) return;
        clearTimeout(freeRedirectTimerRef.current);
        freeRedirectTimerRef.current = setTimeout(() => {
          freeRedirectTimerRef.current = null;
          window.location.assign(outcome.url);
        }, FREE_REDIRECT_DELAY_MS);
        return;
      }
      const stripeUrl = outcome.url;

      // Marker contains no buyer identity; only an analytics-consented return
      // from Stripe can be counted as checkout_cancel.
      rememberCheckoutDeparture(checkoutEdition, String(selectedTT.id), analyticsOptIn);
      // This measures an intended payment redirect, never a successful purchase.
      await trackCheckoutRedirect(selectedEvent, selectedTT, checkoutEdition);
      setStep('select');
      onHide();
      window.location.assign(stripeUrl);
    } catch (err) {
      const isNetworkError =
        err.name === 'TypeError' ||
        (typeof err.message === 'string' &&
          (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')));
      setFormError(
        isNetworkError
          ? t('ticketModal.checkout.errors.networkError')
          : err.message,
      );
    } finally {
      // keepBusy (camino gratuito) deja el envío ocupado a propósito; ver arriba.
      if (!keepBusy) setPurchasing(false);
    }
  };

  const handleHide = () => {
    discountValidationNonce.current += 1;
    // Cerrar cancela la navegación gratuita pendiente. Tras un pedido gratuito completado, al
    // reabrir sólo queda bloqueado un envío que volvería a ser gratuito (freeOrderBlocked).
    cancelPendingFreeRedirect();
    setValidatingDiscount(false);
    setStep('select');
    setFormError(null);
    setFreeOutcome(null);
    setPurchasing(false);
    onHide();
  };

  const isCheckout = step === 'checkout';
  const termsUrl = '/terminos-de-servicio/' + checkoutEdition;
  const privacyUrl = '/politica-de-privacidad/' + checkoutEdition;

  return (
    <Modal
      show={show}
      onHide={handleHide}
      size="xl"
      centered
      scrollable={!isCheckout}
      className="ticket-selection-modal"
    >
      <Modal.Header closeButton style={MODAL_HEADER}>
        <Modal.Title style={{ color: '#f8fafc', fontWeight: 700, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isCheckout ? (
            <>
              <button
                onClick={backToSelect}
                aria-label={t('ticketModal.backToSelect') || 'Volver a la selección'}
                style={{ background: 'none', border: 'none', color: '#00BCD4', cursor: 'pointer', padding: '0 4px 0 0', display: 'flex', alignItems: 'center', fontSize: '1.1rem' }}
              >
                <BsArrowLeft />
              </button>
              <span style={{ color: '#00BCD4' }}>{selectedTT?.name.toUpperCase()}</span>
              {selectedTT && (
                <span style={{ color: '#64748b', fontWeight: 400 }}>
                  {discountPreview ? (
                    <>
                      <s>{formatPrice(selectedTT.price, selectedTT.currency, i18n.language)}</s>
                      {' → '}{formatPrice(discountPreview.finalAmount, discountPreview.currency, i18n.language)}
                    </>
                  ) : formatPrice(selectedTT.price, selectedTT.currency, i18n.language)}
                </span>
              )}
            </>
          ) : (
            <>
              <span style={{ color: '#00BCD4' }}>X-Ops Conference</span>
              {t('ticketModal.titleHighlight')}
            </>
          )}
        </Modal.Title>
      </Modal.Header>

      {isCheckout ? (
        <Form onSubmit={handleSubmit} noValidate>
          <Modal.Body style={{ ...MODAL_BODY, minHeight: '260px' }}>
            {selectedEvent && (
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BsCalendar3 aria-hidden="true" />
                {selectedEvent.name}
                {selectedEvent.location && (
                  <>
                    <BsGeoAlt aria-hidden="true" style={{ marginLeft: '8px' }} />
                    {selectedEvent.location}
                  </>
                )}
              </p>
            )}
            {formError && (
              <Alert variant="danger" role="alert" onClose={() => setFormError(null)} dismissible>
                {formError}
              </Alert>
            )}
            {/* TG-48: si el envio volveria a ser un pedido gratuito y ya hay uno completado en
                esta sesion, el boton de compra queda bloqueado. Sin este aviso el usuario ve
                un boton gris sin saber por que. Ronda 4: no aparece si el envio es un pago. */}
            {freeOrderBlocked && !freeOutcome && (
              <Alert variant="info" role="status">
                {t('ticketModal.checkout.success.freeAlreadyRegistered')}
              </Alert>
            )}
            {freeOutcome && (
              <Alert variant="success" role="status">
                {t('ticketModal.checkout.success.freeRegistered')}
                {freeOutcome === 'unconfirmed' && (
                  <p className="mb-0 mt-2">{t('ticketModal.checkout.success.freeConfirmationUnavailable')}</p>
                )}
              </Alert>
            )}
            {/* Resumen de lo que se compra, ANTES de ir a Stripe.
                Sin esto el comprador sólo veía el nombre del tier y un importe:
                nada le decía si su entrada incluye el Summit o la cena. El
                desglose sale de `entitlements`, la misma fuente que usa el
                check-in, así que lo que se muestra aquí es exactamente lo que
                se validará en la puerta. */}
            {selectedTT && (
              <div
                style={{
                  background: '#161625', border: '1px solid #2a2a4a',
                  borderRadius: '8px', padding: '14px', marginBottom: '20px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px' }}>
                  <strong style={{ color: '#fff' }}>{selectedTT.name}</strong>
                  <span style={{ color: '#00BCD4', fontWeight: 600 }}>
                    {discountPreview
                      ? formatPrice(discountPreview.finalAmount, discountPreview.currency, i18n.language)
                      : formatPrice(selectedTT.price, selectedTT.currency, i18n.language)}
                  </span>
                </div>
                {(() => {
                  // Descripción también aquí: es el último punto donde el
                  // comprador puede leer qué incluye antes de ir a Stripe.
                  const d = getTicketDescription(selectedTT, t, i18n.language, checkoutEdition);
                  return d ? (
                    <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '10px' }}>{d}</p>
                  ) : null;
                })()}
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {getEntitlementBreakdown(selectedTT, checkoutEdition).map(({ code, i18nKey, included }) => (
                    <li
                      key={code}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        marginBottom: '4px', fontSize: '0.82rem',
                        color: included ? '#e2e8f0' : '#94a3b8'
                      }}
                    >
                      {included
                        ? <BsCheckCircleFill style={{ color: '#27ae60', flexShrink: 0 }} aria-hidden="true" />
                        : <BsXCircle style={{ color: '#e74c3c', flexShrink: 0 }} aria-hidden="true" />}
                      <span>{t(i18nKey)}</span>
                    </li>
                  ))}
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8' }}>
                    <BsXCircle style={{ color: '#e74c3c', flexShrink: 0 }} aria-hidden="true" />
                    <span>{t('ticketModal.entitlements.workshops')}</span>
                  </li>
                </ul>
              </div>
            )}
            <Form.Group className="mb-3">
              <Form.Label htmlFor="tm-name" style={{ color: '#ccc' }}>
                {t('ticketModal.checkout.fullName')} <span aria-hidden="true">*</span>
              </Form.Label>
              <Form.Control
                id="tm-name"
                type="text"
                placeholder={t('ticketModal.checkout.fullNamePlaceholder')}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                autoFocus
                maxLength={150}
                style={INPUT_STYLE}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="tm-email" style={{ color: '#ccc' }}>
                {t('ticketModal.checkout.email')} <span aria-hidden="true">*</span>
              </Form.Label>
              <Form.Control
                id="tm-email"
                type="email"
                placeholder="tu@email.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
                style={INPUT_STYLE}
              />
              <Form.Text style={{ color: '#64748b' }}>{t('ticketModal.checkout.emailHint')}</Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="tm-discount" style={{ color: '#ccc' }}>
                {t('ticketModal.checkout.discountLabel')}
              </Form.Label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Form.Control
                  id="tm-discount"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  placeholder={t('ticketModal.checkout.discountPlaceholder')}
                  value={discountCode}
                  onChange={(e) => {
                    discountValidationNonce.current += 1;
                    setValidatingDiscount(false);
                    setDiscountCode(e.target.value.toUpperCase());
                    setDiscountPreview(null);
                    setDiscountError(null);
                  }}
                  disabled={purchasing || validatingDiscount}
                  style={INPUT_STYLE}
                />
                <Button type="button" variant="outline-info" onClick={applyDiscount}
                  disabled={!discountCode.trim() || purchasing || validatingDiscount}>
                  {validatingDiscount ? <Spinner size="sm" /> : t('ticketModal.checkout.applyDiscount')}
                </Button>
              </div>
              {discountError && <div role="alert" style={{ color: '#fca5a5', marginTop: '8px' }}>{discountError}</div>}
              {discountPreview && (
                <Alert variant="success" role="status" style={{ marginTop: '12px' }}>
                  <strong>{discountPreview.code}</strong>
                  {' · '}{t('ticketModal.checkout.discountApplied')}
                  <div>
                    <s>{formatPrice(discountPreview.originalAmount, discountPreview.currency, i18n.language)}</s>
                    {' → '}
                    <strong>{formatPrice(discountPreview.finalAmount, discountPreview.currency, i18n.language)}</strong>
                    {' · '}{t('ticketModal.checkout.saving')}{' '}
                    {formatPrice(discountPreview.discountAmount, discountPreview.currency, i18n.language)}
                  </div>
                </Alert>
              )}
            </Form.Group>
            <p style={{ color: '#c4d1df', fontSize: '0.82rem', marginTop: '12px' }}>
              {checkoutEdition === 'dubai'
                ? t('ticketModal.checkout.dubaiTax')
                : t('ticketModal.checkout.madridTax')}
            </p>
            <div id="tm-legal-disclosure" style={{color:'#e2e8f0',fontSize:'0.84rem',padding:'14px',background:'#1c2032',border:'1px solid #46536a',borderRadius:8}}>
              <strong style={{display:'block',color:'#fff',marginBottom:9}}>{t('ticketModal.checkout.preContractHeading')}</strong>
              <p style={{marginBottom:8}}>{t('ticketModal.checkout.organizerNotice')}</p>
              <p style={{marginBottom:8}}>{t('ticketModal.checkout.paymentNotice')}</p>
              <p style={{marginBottom:8}}>{checkoutEdition === 'dubai'
                ? t('ticketModal.checkout.withdrawalDubai')
                : t('ticketModal.checkout.withdrawalMadrid')}</p>
              <p style={{marginBottom:8}}>{t('ticketModal.checkout.sponsorDisclosure')}</p>
              <p style={{marginBottom:8}}>{t('ticketModal.checkout.filmingDisclosure')}</p>
              <p style={{marginBottom:8,color:'#c8d6e5'}}>{t('ticketModal.checkout.versionLabel')}: {legalVersionForEdition(checkoutEdition)}</p>
              <nav aria-label={t('ticketModal.checkout.preContractHeading')} style={{display:'flex',gap:12,flexWrap:'wrap'}}>
                <a target="_blank" rel="noopener noreferrer" href="/aviso-legal">{t('ticketModal.checkout.legalNotice')}</a>
                <a target="_blank" rel="noopener noreferrer" href={termsUrl}>{t('ticketModal.checkout.termsLink')}</a>
                <a target="_blank" rel="noopener noreferrer" href={privacyUrl}>{t('ticketModal.checkout.privacyLink')}</a>
                <a target="_blank" rel="noopener noreferrer" href="/privacidad-patrocinadores">{t('ticketModal.checkout.sponsorLink')}</a>
                <a target="_blank" rel="noopener noreferrer" href="/fotografia-y-video">{t('ticketModal.checkout.filmingLink')}</a>
              </nav>
            </div>
            <Form.Check className="mt-3" type="checkbox" id="tm-terms" required
              aria-describedby="tm-legal-disclosure"
              checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)}
              label={t('ticketModal.checkout.acceptTerms')} style={{color:'#e2e8f0',fontSize:'0.85rem'}} />
          </Modal.Body>
          <Modal.Footer style={MODAL_FOOTER}>
            <Button variant="outline-secondary" onClick={backToSelect}>
              {t('ticketModal.checkout.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={purchasing || freeOrderBlocked || !acceptedTerms || validatingDiscount}
              style={{ background: '#00BCD4', border: 'none', color: '#0A0F2E', fontWeight: 700 }}
            >
              {purchasing ? <Spinner size="sm" /> : t('ticketModal.checkout.submit')}
            </Button>
          </Modal.Footer>
        </Form>
      ) : (
        <>
          <Modal.Body style={{ ...MODAL_BODY, minHeight: '300px' }}>
            <Container fluid>
              {countdownTargetDate && (
                <Row className="justify-content-center text-center mb-4">
                  <Col xs="auto">
                    <CountdownTimer targetDate={countdownTargetDate} />
                  </Col>
                </Row>
              )}

              <Row className="justify-content-center text-center mb-4">
                <Col lg={8}>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #FFD600 0%, #f59e0b 100%)',
                      borderRadius: '8px',
                      padding: '10px 20px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#0A0F2E',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                    }}
                  >
                    <BsStar aria-hidden="true" />
                    <span>{t('ticketModal.earlyBird')}</span>
                  </div>
                </Col>
              </Row>

              {loadingEvents && (
                <Row className="justify-content-center mb-4">
                  <Col xs="auto" className="text-center">
                    <Spinner animation="border" style={{ color: '#00BCD4' }} />
                    <p className="mt-2 text-muted">{t('ticketModal.loading')}</p>
                  </Col>
                </Row>
              )}

              {loadError && (
                <Row className="justify-content-center mb-4">
                  <Col lg={10}>
                    <Alert variant="danger">
                      <div>{loadError}</div>
                      <Button
                        variant="outline-light"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          // Cierra y reabre el modal para forzar un nuevo fetch.
                          // Más limpio: recargar la página si el error persiste.
                          onHide();
                          setTimeout(() => {
                            try { window.location.reload(); } catch (_) {}
                          }, 50);
                        }}
                      >
                        {t('common.retry')}
                      </Button>
                    </Alert>
                  </Col>
                </Row>
              )}

              {events.map((ev) => (
                <div key={ev.id} className="event-section mb-5">
                  <Row className="mb-3">
                    <Col>
                      <h2 style={{ color: '#00BCD4', fontWeight: 700, fontSize: '1.4rem' }}>
                        {ev.name}
                      </h2>
                      <div style={{ display: 'flex', gap: '16px', color: '#94a3b8', fontSize: '0.9rem', marginTop: '6px', flexWrap: 'wrap' }}>
                        {ev.startDate && (
                          <span>
                            <BsCalendar3 className="me-1" aria-hidden="true" />
                            {formatDate(ev.startDate, i18n.language)}
                            {/* Dubái es una jornada única: el endDate de la API (1-dic) no se muestra. */}
                            {ev.endDate && ev.endDate !== ev.startDate && editionFromEvent(ev, '') !== 'dubai' && ` — ${formatDate(ev.endDate, i18n.language)}`}
                          </span>
                        )}
                        {ev.location && (
                          <span>
                            <BsGeoAlt className="me-1" aria-hidden="true" />
                            {ev.location}
                          </span>
                        )}
                      </div>
                    </Col>
                  </Row>

                  <Row className="justify-content-center">
                    {ev.ticketTypes.length === 0 && (
                      <Col>
                        <p className="text-muted">{t('ticketModal.noTickets')}</p>
                      </Col>
                    )}
                    {/* Decisión de producto 2026-09-17: Summit SÍ incluye Conference
                        (y la speakers dinner). Ya no hace falta un tier "combo": la
                        jerarquía vive en `entitlements`, que expone la API. */}
                    {ev.ticketTypes.map((tt) => {
                      const style = getProductStyle(tt);
                      const entitlementBreakdown = getEntitlementBreakdown(tt, editionFromEvent(ev, ''));
                      const onSale = isSaleActive(tt);
                      const notYetOpen = !onSale && toDate(tt.saleStartDate) && new Date() < toDate(tt.saleStartDate);
                      const saleOpensOn = notYetOpen ? formatSaleDate(tt.saleStartDate, i18n.language || 'es') : null;
                      return (
                        <Col md={6} lg={4} key={tt.id} className="mb-4">
                          <Card
                            className={`ticket-card ${style.highlighted ? 'highlighted' : ''}`}
                            style={{
                              background: style.highlighted ? '#1e1e3a' : '#161625',
                              border: style.highlighted ? '2px solid #00BCD4' : '1px solid #2a2a4a',
                              borderRadius: '12px',
                              color: '#e0e0e0',
                              position: 'relative',
                              height: '100%',
                            }}
                          >
                            {style.badge && (
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '-12px',
                                  left: '50%',
                                  transform: 'translateX(-50%)',
                                  background: '#FFD600',
                                  color: '#0A0F2E',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '3px 12px',
                                  borderRadius: '20px',
                                  whiteSpace: 'nowrap',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <BsStar aria-hidden="true" /> {style.badge}
                              </div>
                            )}
                            <Card.Body style={{ paddingTop: style.badge ? '24px' : undefined, display: 'flex', flexDirection: 'column' }}>
                              <h3 style={{ color: '#f8fafc', fontWeight: 700, fontSize: '1.1rem', letterSpacing: '0.06em', marginBottom: '8px' }}>
                                {tt.name.toUpperCase()}
                              </h3>
                              <div style={{ marginBottom: '12px' }}>
                                <span style={{ fontSize: '2rem', fontWeight: 800, color: '#00BCD4' }}>
                                  {formatPrice(tt.price, tt.currency, i18n.language)}
                                </span>
                              </div>
                              {(() => {
                                const description = getTicketDescription(tt, t, i18n.language, editionFromEvent(ev, ''));
                                if (!description) return null;
                                return (
                                  <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '12px' }}>
                                    {description}
                                  </p>
                                );
                              })()}
                              {/* Desglose de entitlements: qué incluye y qué NO.
                                  Antes aquí había tres bullets fijos ("Full event access",
                                  "todas las sesiones", "material") más condicionales por
                                  `name.toLowerCase() === 'summit'`. Eso rompía con cualquier
                                  renombrado y afirmaba lo mismo para un Conference de 45 EUR
                                  que para un Summit de 200 EUR.
                                  Ahora sale de `tt.entitlements`, que expone la API. */}
                              <ul style={{ listStyle: 'none', padding: 0, marginBottom: '16px', flex: 1 }}>
                                {entitlementBreakdown.map(({ code, i18nKey, included }) => (
                                  <li
                                    key={code}
                                    style={{
                                      display: 'flex', alignItems: 'center', gap: '8px',
                                      marginBottom: '6px', fontSize: '0.85rem',
                                      color: included ? undefined : '#94a3b8'
                                    }}
                                  >
                                    {included
                                      ? <BsCheckCircleFill style={{ color: '#27ae60', flexShrink: 0 }} aria-hidden="true" />
                                      : <BsXCircle style={{ color: '#e74c3c', flexShrink: 0 }} aria-hidden="true" />}
                                    <span>{t(i18nKey)}</span>
                                  </li>
                                ))}
                                {/* Los workshops premium no se venden todavía (producto
                                    futuro): se muestran siempre como no incluidos para que
                                    nadie los dé por hecho. */}
                                <li style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '0.85rem', color: '#94a3b8' }}>
                                  <BsXCircle style={{ color: '#e74c3c', flexShrink: 0 }} aria-hidden="true" />
                                  <span>{t('ticketModal.entitlements.workshops')}</span>
                                </li>
                              </ul>
                              {onSale && editionFromEvent(ev, '') === 'dubai' && (
                                <p style={{
                                  color: '#94a3b8', fontSize: '0.8rem', marginBottom: '10px',
                                  textAlign: 'center'
                                }}>
                                  {t('ticketModal.closedEventNote')}
                                </p>
                              )}
                              <Button
                                variant={onSale ? style.ctaVariant : 'secondary'}
                                style={{ width: '100%', fontWeight: 600 }}
                                onClick={() => onSale && openCheckout(ev, tt)}
                                disabled={!onSale}
                              >
                                {onSale
                                  ? (editionFromEvent(ev, '') === 'dubai'
                                      // Dubái es un evento cerrado: el CTA pide la
                                      // entrada, no la compra.
                                      ? t('ticketModal.requestAccess')
                                      : (tt.name === 'Entrada General'
                                          ? t('ticketModal.checkout.title')
                                          : `${t('ticketModal.checkout.title')} ${tt.name}`))
                                  : saleOpensOn
                                    ? t('ticketModal.saleOpensOn', { date: saleOpensOn })
                                    : t('ticketModal.saleClosed')}
                              </Button>
                            </Card.Body>
                          </Card>
                        </Col>
                      );
                    })}
                  </Row>
                </div>
              ))}
            </Container>
          </Modal.Body>

          <Modal.Footer style={MODAL_FOOTER}>
            <Button variant="outline-secondary" onClick={handleHide}>
              {t('ticketModal.close')}
            </Button>
          </Modal.Footer>
        </>
      )}
    </Modal>
  );
};

export default TicketModal;
